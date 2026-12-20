import { AcApDocManager, layoutBackgroundColorFromRgb, layoutBackgroundSysVar } from '@mlightcad/cad-simple-viewer'
import { AcDbSysVarManager } from '@mlightcad/data-model'
import type { Background } from '@/types/engine'
import { redrawDrawing, waitUntilDrawn } from './view'

const BACKGROUND_RGB = { dark: 0x000000, light: 0xffffff } as const

// 화면의 색이 아니라 시스템 변수를 바꾸는 것은 배치를 바꿀 때마다 엔진이 변수의 값으로 되돌리기 때문. 변수는 모형과 배치에 하나씩 있음
export async function switchBackground(next: Background): Promise<void> {
  const { curView, curDocument } = AcApDocManager.instance
  curView.setReadingMode(next === 'mono')
  if (next === 'mono') {
    await waitUntilDrawn()
    return
  }
  const isModel = curView.activeLayoutBtrId === curView.modelSpaceBtrId
  const color = layoutBackgroundColorFromRgb(BACKGROUND_RGB[next])
  AcDbSysVarManager.instance().setVar(layoutBackgroundSysVar(isModel), color, curDocument.database)
  await redrawDrawing()
}
