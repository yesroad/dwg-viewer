import { AcApDocManager, AcEdOpenMode, eventBus } from '@mlightcad/cad-simple-viewer'
import { ACGI_PAPER_SPACE_BACKGROUND, type AcDbDatabase, type AcDbProgressdEventArgs } from '@mlightcad/data-model'
import { startEngine } from './setup'
import { waitUntilDrawn } from './view'

function hasObject(database: AcDbDatabase): boolean {
  return [...database.tables.blockTable.newIterator()].some(
    (block) => (block.isModelSapce || block.isPaperSapce) && block.newIterator().count > 0,
  )
}

// 엔진은 문자를 다 만든 뒤에야 바탕색을 맞추기 때문에, 배치로 시작하는 도면은 머리글을 읽은 때 종이색으로 바꿔 둠. 빼면 기본색 문자가 흰 종이에 흰색으로 남음
function preparePaperBackground({ database, subStage, subStageStatus }: AcDbProgressdEventArgs) {
  if (subStage !== 'HEADER' || subStageStatus !== 'END' || database.tilemode !== 0) return
  AcApDocManager.instance.curView.backgroundColor = ACGI_PAPER_SPACE_BACKGROUND
}

export async function openDrawing(container: HTMLElement, fileName: string, content: ArrayBuffer): Promise<void> {
  const engine = await startEngine(container)
  // 엔진이 이전 도면을 닫지 않고 쌓아 두기 때문
  await engine.closeDocument()
  // 같은 신호가 모형을 다시 그릴 때도 오기 때문에 여는 동안에만 들음
  eventBus.on('open-file-progress', preparePaperBackground)
  const isOpened = await engine
    .openDocument(fileName, content, { mode: AcEdOpenMode.Review, progressiveRendering: true })
    .finally(() => eventBus.off('open-file-progress', preparePaperBackground))
  // 깨진 파일도 엔진이 빈 도면을 주고 성공으로 답하기 때문에 객체가 있는지도 확인
  if (!isOpened || !hasObject(engine.curDocument.database)) throw new Error(`도면을 읽지 못함: ${fileName}`)
  await waitUntilDrawn()
}

export async function closeDrawing(): Promise<void> {
  await AcApDocManager.instance.closeDocument()
}
