import { AcApDocManager, AcEdOpenMode } from '@mlightcad/cad-simple-viewer'
import type { AcDbDatabase } from '@mlightcad/data-model'
import { startEngine } from './setup'

function hasObject(database: AcDbDatabase): boolean {
  return [...database.tables.blockTable.newIterator()].some(
    (block) => (block.isModelSapce || block.isPaperSapce) && block.newIterator().count > 0,
  )
}

export async function openDrawing(container: HTMLElement, fileName: string, content: ArrayBuffer): Promise<void> {
  const engine = await startEngine(container)
  // 엔진이 이전 도면을 닫지 않고 쌓아 두기 때문
  await engine.closeDocument()
  const isOpened = await engine.openDocument(fileName, content, {
    mode: AcEdOpenMode.Review,
    progressiveRendering: true,
  })
  // 깨진 파일도 엔진이 빈 도면을 주고 성공으로 답하기 때문에 객체가 있는지도 확인
  if (!isOpened || !hasObject(engine.curDocument.database)) throw new Error(`도면을 읽지 못함: ${fileName}`)
  await engine.curView.waitUntilIdle()
}

export async function closeDrawing(): Promise<void> {
  await AcApDocManager.instance.closeDocument()
}
