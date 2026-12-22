import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { acdbHostApplicationServices } from '@mlightcad/data-model'
import type { DrawingLayout } from '@/types/engine'
import { layoutState } from './status'
import { fitDrawing, getDrawingExtents, redrawDrawing } from './view'

function readLayouts(): DrawingLayout[] {
  const { database } = AcApDocManager.instance.curDocument
  const modelId = database.tables.blockTable.modelSpace.objectId
  return [...database.objects.layout.newIterator()]
    .toSorted((a, b) => a.tabOrder - b.tabOrder)
    .map((layout) => {
      const isModel = layout.blockTableRecordId === modelId
      return { id: layout.blockTableRecordId, name: isModel ? '모형' : layout.layoutName, isModel }
    })
}

export async function switchLayout(id: string): Promise<void> {
  // 처음 가는 배치를 엔진이 아직 빈 채로 맞춰, 바꾸는 동안 배율이 수만 %로 보이는 문제
  AcApDocManager.instance.curView.markLayoutAsInitialized(id)
  acdbHostApplicationServices().layoutManager.setCurrentLayoutBtrId(id)
  layoutState.set({ layouts: layoutState.getSnapshot().layouts, activeId: id })
  await redrawDrawing()
  fitDrawing()
}

// 빈 배치를 보던 채로 저장된 도면이 흰 종이로만 열리는 것 방지
async function leaveEmptyLayout() {
  const { modelSpaceBtrId, activeLayoutBtrId } = AcApDocManager.instance.curView
  if (activeLayoutBtrId !== modelSpaceBtrId && !getDrawingExtents()) await switchLayout(modelSpaceBtrId)
}

export async function startLayouts(): Promise<void> {
  layoutState.set({ layouts: readLayouts(), activeId: AcApDocManager.instance.curView.activeLayoutBtrId })
  await leaveEmptyLayout()
}
