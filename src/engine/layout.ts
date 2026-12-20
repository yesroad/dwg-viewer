import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { acdbHostApplicationServices } from '@mlightcad/data-model'
import type { DrawingLayout } from '@/types/engine'
import { layoutState } from './status'
import { fitDrawing, redrawDrawing } from './view'

function readLayouts(): DrawingLayout[] {
  const { database } = AcApDocManager.instance.curDocument
  const modelId = database.tables.blockTable.modelSpace.objectId
  return [...database.objects.layout.newIterator()]
    .toSorted((a, b) => a.tabOrder - b.tabOrder)
    .map((layout) => ({
      id: layout.blockTableRecordId,
      name: layout.layoutName,
      isModel: layout.blockTableRecordId === modelId,
    }))
}

export async function switchLayout(id: string): Promise<void> {
  acdbHostApplicationServices().layoutManager.setCurrentLayoutBtrId(id)
  layoutState.set({ layouts: layoutState.getSnapshot().layouts, activeId: id })
  await redrawDrawing()
  await fitDrawing()
}

// 빈 배치를 보던 채로 저장된 도면이 흰 종이로만 열리는 것 방지
async function leaveEmptyLayout() {
  const { curView } = AcApDocManager.instance
  const { modelSpaceBtrId, activeLayoutBtrId } = curView
  if (activeLayoutBtrId !== modelSpaceBtrId && !curView.getDrawingExtents()) await switchLayout(modelSpaceBtrId)
}

export async function startLayouts(): Promise<void> {
  layoutState.set({ layouts: readLayouts(), activeId: AcApDocManager.instance.curView.activeLayoutBtrId })
  await leaveEmptyLayout()
}
