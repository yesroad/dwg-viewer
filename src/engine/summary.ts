import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import type { DrawingSummary } from '@/types/drawing'
import { getReplacedFonts } from '@/utils/replacedFonts'
import { layoutState } from './status'

export function readReplacedFonts(): string[] {
  const { textStyleTable } = AcApDocManager.instance.curDocument.database.tables
  return getReplacedFonts(
    [...textStyleTable.newIterator()].flatMap(({ fileName, bigFontFileName }) => [fileName, bigFontFileName]),
  )
}

export function readSummary(): DrawingSummary {
  const { blockTable } = AcApDocManager.instance.curDocument.database.tables
  const layoutBlocks = [...blockTable.newIterator()].filter((block) => block.isModelSapce || block.isPaperSapce)
  return {
    entityCount: layoutBlocks.reduce((sum, block) => sum + block.newIterator().count, 0),
    layouts: layoutState.getSnapshot().layouts.map((layout) => layout.name),
    replacedFonts: readReplacedFonts(),
  }
}
