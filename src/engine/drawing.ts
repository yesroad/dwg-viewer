import { AcApDocManager, AcEdOpenMode, eventBus, readLayoutBackgroundColor } from '@mlightcad/cad-simple-viewer'
import type { AcDbDatabase, AcDbProgressdEventArgs } from '@mlightcad/data-model'
import { startEngine } from './setup'
import { hasGradientHatch, redrawDrawing, releaseGeometries, waitUntilDrawn } from './view'

function hasObject(database: AcDbDatabase): boolean {
  return [...database.tables.blockTable.newIterator()].some(
    (block) => (block.isModelSapce || block.isPaperSapce) && block.newIterator().count > 0,
  )
}

// 엔진은 문자를 만들 때의 바탕색으로 글자색을 굳히고, 새 도면의 바탕색은 다 읽은 뒤에야 맞추기 때문. 미리 맞추지 않으면 앞 도면과 바탕이 다를 때 기본색 문자가 바탕과 같은 색이 되는 문제
function prepareBackground({ database, subStage, subStageStatus }: AcDbProgressdEventArgs) {
  if (subStage !== 'HEADER' || subStageStatus !== 'END') return
  AcApDocManager.instance.curView.backgroundColor = readLayoutBackgroundColor(database, database.tilemode !== 0)
}

export async function closeDrawing(): Promise<void> {
  releaseGeometries()
  await AcApDocManager.instance.closeDocument()
}

export async function openDrawing(container: HTMLElement, fileName: string, content: ArrayBuffer): Promise<void> {
  const engine = await startEngine(container)
  // 엔진이 이전 도면을 닫지 않고 쌓아 두기 때문
  await closeDrawing()
  // 엔진과 폰트를 기다리는 동안 화면을 떠나면, 그때는 닫을 도면이 아직 없어서 안 보이는 도면이 메모리에 남기 때문
  if (!container.isConnected) throw new Error(`여는 중에 화면을 떠남: ${fileName}`)
  // 여는 동안에만 듣는 것은 같은 신호가 다시 그릴 때도 오기 때문
  eventBus.on('open-file-progress', prepareBackground)
  const isOpened = await engine
    .openDocument(fileName, content, { mode: AcEdOpenMode.Review, progressiveRendering: true })
    .finally(() => eventBus.off('open-file-progress', prepareBackground))
  // 깨진 파일도 엔진이 빈 도면을 주고 성공으로 답하기 때문에 객체가 있는지도 확인
  if (!isOpened || !hasObject(engine.curDocument.database)) throw new Error(`도면을 읽지 못함: ${fileName}`)
  await waitUntilDrawn()
  // 엔진이 다 읽은 뒤에 바탕색을 한 번 더 적용하면서, 기본색 그러데이션 해치의 두 색을 한 색으로 덮어쓰기 때문
  if (hasGradientHatch()) await redrawDrawing()
}
