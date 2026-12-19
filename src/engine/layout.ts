import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { acdbHostApplicationServices } from '@mlightcad/data-model'
import type { DrawingLayout } from '@/types/engine'
import { fitDrawing, redrawDrawing } from './view'

export function getLayouts(): DrawingLayout[] {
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

export function getActiveLayoutId(): string {
  return AcApDocManager.instance.curView.activeLayoutBtrId
}

export async function switchLayout(id: string): Promise<void> {
  acdbHostApplicationServices().layoutManager.setCurrentLayoutBtrId(id)
  await redrawDrawing()
  fitDrawing()
}
