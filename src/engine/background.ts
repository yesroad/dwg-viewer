import { AcApDocManager, layoutBackgroundColorFromRgb, layoutBackgroundSysVar } from '@mlightcad/cad-simple-viewer'
import { AcDbSysVarManager } from '@mlightcad/data-model'
import type { Background, SpaceBackgrounds } from '@/types/engine'
import { redrawDrawing, waitUntilDrawn } from './view'

type Space = keyof SpaceBackgrounds

const BACKGROUND_RGB = { dark: 0x000000, light: 0xffffff } as const

// 화면의 색이 아니라 시스템 변수를 바꾸는 것은 배치를 바꿀 때마다 엔진이 변수의 값으로 되돌리기 때문. 변수는 모형과 배치에 하나씩 있음
function setSpaceBackground(space: Space, background: SpaceBackgrounds[Space]) {
  const color = layoutBackgroundColorFromRgb(BACKGROUND_RGB[background])
  const { database } = AcApDocManager.instance.curDocument
  AcDbSysVarManager.instance().setVar(layoutBackgroundSysVar(space === 'model'), color, database)
}

export function getActiveSpace(): Space {
  const { activeLayoutBtrId, modelSpaceBtrId } = AcApDocManager.instance.curView
  return activeLayoutBtrId === modelSpaceBtrId ? 'model' : 'layout'
}

export function applyBackgrounds({ model, layout }: SpaceBackgrounds): void {
  setSpaceBackground('model', model)
  setSpaceBackground('layout', layout)
}

export async function switchBackground(next: Background): Promise<void> {
  AcApDocManager.instance.curView.setReadingMode(next === 'mono')
  if (next === 'mono') {
    await waitUntilDrawn()
    return
  }
  setSpaceBackground(getActiveSpace(), next)
  await redrawDrawing()
}
