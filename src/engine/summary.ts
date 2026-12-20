import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import type { DrawingSummary } from '@/types/drawing'
import { layoutState } from './status'

// 앱에 실은 도면 폰트. 이 이름이 아니면 이 폰트로 바꿔 그린 것
const DRAWING_FONT_NAME = /^noto ?sans ?(cjk )?kr/i

export function readSummary(): DrawingSummary {
  const { tables } = AcApDocManager.instance.curDocument.database
  const layoutBlocks = [...tables.blockTable.newIterator()].filter((block) => block.isModelSapce || block.isPaperSapce)
  const fonts = [...tables.textStyleTable.newIterator()].flatMap(({ fileName, bigFontFileName }) => [
    fileName,
    bigFontFileName,
  ])
  return {
    entityCount: layoutBlocks.reduce((sum, block) => sum + block.newIterator().count, 0),
    layouts: layoutState.getSnapshot().layouts.map((layout) => layout.name),
    replacedFonts: [...new Set(fonts)].filter((font) => font !== '' && !DRAWING_FONT_NAME.test(font)),
  }
}
