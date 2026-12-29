import { AcApDocManager, AcEdOpenMode, eventBus, readLayoutBackgroundColor } from '@mlightcad/cad-simple-viewer'
import type { AcApDocument, AcDbDocumentEventArgs } from '@mlightcad/cad-simple-viewer'
import {
  AcDbUnitsValue,
  type AcDbDatabase,
  type AcDbParsingTaskStats,
  type AcDbProgressdEventArgs,
} from '@mlightcad/data-model'
import { DRAW_TIMEOUT_MS, LARGE_DRAWING_BYTES, OPEN_CHUNK_SIZE } from '@/constants/limits'
import { getDevice } from '@/services/device'
import type { Annotation } from '@/types/annotation'
import type { DrawingFormat } from '@/types/drawing'
import type { SpaceBackgrounds } from '@/types/engine'
import { restoreAnnotation } from './annotation'
import { applyBackgrounds } from './background'
import { collectGarbage } from './collectGarbage'
import { startLayers } from './layer'
import { startLayouts } from './layout'
import { dropLazyEntities } from './lazyEntities'
import { cancelMarkup } from './markup'
import { cancelMeasuring, clearMeasurement } from './measure'
import { OpenError } from './openError'
import { canLoadParser, moveEngine, startEngine } from './setup'
import { openProgress, resetStatus, trackAnnotation, unknownObjectCount } from './status'
import {
  fitDrawing,
  hasGradientHatch,
  pausePainting,
  redrawDrawing,
  releaseGeometries,
  resumePainting,
  resumePaintingAfterFrame,
  waitUntilDrawn,
} from './view'

type OpenOptions = {
  container: HTMLElement
  format: DrawingFormat
  content: ArrayBuffer
  backgrounds: SpaceBackgrounds
  // 이 도면에 저장해 둔 마크업과 측정
  annotation: Annotation
  // 중단하면 도면을 닫음. 여는 중이어도, 다 연 뒤여도 같음
  signal: AbortSignal
}

// 앞 도면을 닫는 일. 끝나기 전에 다음 도면을 열면 엔진이 새 도면까지 함께 지우는 문제
let closing: Promise<unknown> = Promise.resolve()

// 다 연 도면을 남겨 두고 화면을 떠났는지
let isPaused = false

// 앞 도면을 읽는 일. 여는 중에 떠나도 엔진은 끝까지 읽고, 그사이에 넘긴 열기는 중단해도 대기 줄에서 빼지 않음. 앞 도면을 다 읽은 뒤에 넘기지 않으면, 떠난 도면이 뒤늦게 열려 그다음 도면부터 로딩에서 멈추는 문제
let reading: Promise<unknown> = Promise.resolve()

function hasObject(database: AcDbDatabase): boolean {
  return [...database.tables.blockTable.newIterator()].some(
    (block) => (block.isModelSapce || block.isPaperSapce) && block.newIterator().count > 0,
  )
}

function stopWorking() {
  // 아래에서 명령을 끝내고 측정을 지우는 것이 저장된 기록을 덮지 않게 먼저 끔
  trackAnnotation(false)
  cancelMeasuring()
  cancelMarkup()
  clearMeasurement()
}

function closeDrawing() {
  const { curView, curDocument } = AcApDocManager.instance
  stopWorking()
  resetStatus()
  releaseGeometries()
  curView.setReadingMode(false)
  closing = AcApDocManager.instance.closeDocument()
  // 떠나지 않고 닫은 도면은 PDF로 저장하는 일 등이 아직 쓰고 있을 수 있음
  if (isPaused) closing = closing.then(() => dropReferences(curDocument.database))
  isPaused = false
}

// 닫은 뒤에도 다음 도면을 다 열 때까지 남는 참조를 끊음. 끊지 않으면 큰 도면 두 개가 함께 메모리에 있어 휴대폰에서 탭이 꺼짐
function dropReferences(database: AcDbDatabase) {
  // three는 마지막에 그린 도형을 다음에 그릴 때까지 들고 있는데, 여는 동안에는 그리지 않음
  AcApDocManager.instance.curView.renderer.internalRenderer.renderLists.dispose()
  // 엔진의 변환기와 진행 표시는 도면 자료를 다음 도면을 읽을 때까지 들고 있음
  dropLazyEntities(database)
  database['clear']()
}

function hasParsingStats(data: unknown): data is AcDbParsingTaskStats {
  return typeof data === 'object' && data !== null && 'unknownEntityCount' in data
}

// 같은 신호가 다시 그릴 때도 오기 때문에 여는 동안에만 듣는 방식
function listenProgress(database: AcDbDatabase, format: DrawingFormat, signal: AbortSignal): () => void {
  const handleProgress = (event: AcDbProgressdEventArgs) => {
    if (event.database !== database || signal.aborted) return
    openProgress.set(Math.round(event.percentage))
    // DXF는 모르는 종류의 객체도 도면 자료에 남아 있어, 함께 세면 두 번 세는 문제
    if (format === 'dwg' && hasParsingStats(event.data)) unknownObjectCount.set(event.data.unknownEntityCount)
    // 엔진은 문자를 만들 때의 바탕색으로 글자색을 굳히고, 새 도면의 바탕색은 다 읽은 뒤에야 맞추기 때문. 미리 맞추지 않으면 앞 도면과 바탕이 다를 때 기본색 문자가 바탕과 같은 색이 되는 문제
    if (event.subStage === 'HEADER' && event.subStageStatus === 'END') {
      AcApDocManager.instance.curView.backgroundColor = readLayoutBackgroundColor(database, database.tilemode !== 0)
    }
  }
  eventBus.on('open-file-progress', handleProgress)
  return () => eventBus.off('open-file-progress', handleProgress)
}

// 엔진은 도면을 다 읽은 뒤에도 빈 화면 점검과 화면 맞추기를 따로 이어 가기 때문. 그 사이에 화면을 비우고 다시 그리면 엔진이 빈 도면으로 알고 객체를 레이어보다 먼저 불러와, 뒤따라온 레이어 색이 그러데이션을 덮는 문제
function waitUntilSettled(opened: AcApDocument): Promise<void> {
  const { initialSceneReady, openFailed, openCancelled } = AcApDocManager.instance.events
  return new Promise((resolve) => {
    const handleSettled = ({ doc }: AcDbDocumentEventArgs) => {
      if (doc !== opened) return
      initialSceneReady.removeEventListener(handleSettled)
      openFailed.removeEventListener(handleSettled)
      openCancelled.removeEventListener(handleSettled)
      resolve()
    }
    initialSceneReady.addEventListener(handleSettled)
    openFailed.addEventListener(handleSettled)
    openCancelled.addEventListener(handleSettled)
  })
}

export async function openDrawing({
  container,
  format,
  content,
  backgrounds,
  annotation,
  signal,
}: OpenOptions): Promise<void> {
  const engine = await startEngine(container)
  await reading
  await closing
  // 사파리는 앞 도면을 닫아도 바로 치우지 않음
  if (getDevice() === 'ios' && content.byteLength >= LARGE_DRAWING_BYTES) await collectGarbage()
  signal.throwIfAborted()
  signal.addEventListener('abort', closeDrawing, { once: true })

  const { curDocument } = engine
  const { database } = curDocument
  // 단위가 적혀 있지 않은 DXF를 열면 엔진이 제 기본값(mm)이나 앞 도면의 단위를 그대로 두는 문제
  database.insunits = AcDbUnitsValue.Undefined
  applyBackgrounds(backgrounds)
  const settled = waitUntilSettled(curDocument)
  // 여는 데 실패하거나 도중에 떠나면 다음 도면을 다 열 때까지 그대로 둠. 그사이에 보이는 도면이 없음
  pausePainting()
  const stopListening = listenProgress(database, format, signal)
  // 엔진이 확장자를 보고 읽는 방법을 고르는데, 사용자의 파일 이름은 내용과 다를 수 있어 쓰지 않음
  const opening = engine.openDocument(`drawing.${format}`, content, {
    mode: AcEdOpenMode.Review,
    // 켜면 엔진이 그리는 동안 도면 전체의 범위를 거듭 다시 재서 화면을 맞추는데, 큰 도면은 이 일만으로 10분을 넘김. 다 그릴 때까지 진행 화면으로 가려 두므로 도중의 그림도 쓰이지 않음
    progressiveRendering: false,
    minimumChunkSize: OPEN_CHUNK_SIZE,
    timeout: DRAW_TIMEOUT_MS,
  })
  reading = Promise.allSettled([opening])
  const isOpened = await opening.finally(stopListening)
  signal.throwIfAborted()
  if (!isOpened) {
    // DXF는 워커 없이 읽으므로 연결과 관계없음
    const isConnected = format === 'dxf' || (await canLoadParser())
    throw new OpenError(isConnected ? 'unknown' : 'connection', { cause: database.lastOpenError })
  }
  // 깨진 파일도 엔진이 빈 도면을 주고 성공으로 답하기 때문
  if (!hasObject(database)) throw new OpenError('damaged')

  await settled
  signal.throwIfAborted()
  await waitUntilDrawn()
  signal.throwIfAborted()
  // 엔진이 다 읽은 뒤에 바탕색을 한 번 더 적용하면서, 기본색 그러데이션 해치의 두 색을 한 색으로 덮어쓰기 때문
  if (hasGradientHatch()) await redrawDrawing()
  signal.throwIfAborted()
  await startLayouts()
  signal.throwIfAborted()
  startLayers()
  // 배치로 열리는 도면은 엔진이 저장된 범위를 보여 줄 때가 있어, 시작 화면을 전체 보기로 맞춤
  fitDrawing()
  restoreAnnotation(annotation)
  trackAnnotation(true)
  resumePainting()
}

// 화면을 떠나도 닫지 않고 남겨 둠. 배치, 배율, 레이어, 배경이 그대로 남고, 보이지 않는 동안에는 그리지 않음
export function pauseDrawing(): void {
  stopWorking()
  // 다음에 다른 도면을 열 때 이 도면의 진행률이 잠깐 보이는 것 방지
  openProgress.set(0)
  pausePainting()
  isPaused = true
}

// 남겨 둔 도면을 새 화면에서 이어서 보여 줌
export function resumeDrawing(container: HTMLElement, annotation: Annotation): void {
  isPaused = false
  moveEngine(container)
  restoreAnnotation(annotation)
  trackAnnotation(true)
  resumePaintingAfterFrame()
}
