import type { SheetLayout } from '@/types/export'

// 엔진의 PDF는 범위를 쪽의 가로와 세로 각각 2%만큼 안쪽에, 같은 배율로 가운데에 그림
const PAGE_PADDING_RATIO = 0.02
// 엔진이 모형을 PDF로 낼 때 넘지 않는 용지(A0)의 긴 변(pt)
const MAX_PAGE_LONG_SIDE = (1189 / 25.4) * 72

// 장마다 떼어 낸 쪽. 크기(pt)와, 한 번에 그린 쪽을 놓을 자리와 배율
export type SheetPage = { width: number; height: number; x: number; y: number; scale: number }

// 한 장의 쪽은 실제 크기(1:1)로, A0보다 크면 A0에 맞춤. 한 번에 그린 쪽을 키워 그 장만 보이게 놓음
export function placeSheetPages(
  wholeWidth: number,
  wholeHeight: number,
  { box, frames, pointsPerUnit }: SheetLayout,
): SheetPage[] {
  const boxWidth = box.max.x - box.min.x
  const boxHeight = box.max.y - box.min.y
  const drawn = Math.min(
    (wholeWidth * (1 - 2 * PAGE_PADDING_RATIO)) / boxWidth,
    (wholeHeight * (1 - 2 * PAGE_PADDING_RATIO)) / boxHeight,
  )
  const originX = (wholeWidth - boxWidth * drawn) / 2
  const originY = (wholeHeight - boxHeight * drawn) / 2
  return frames.map(({ min, max }) => {
    const width = max.x - min.x
    const height = max.y - min.y
    const unit = Math.min(pointsPerUnit, MAX_PAGE_LONG_SIDE / Math.max(width, height))
    const scale = unit / drawn
    return {
      width: width * unit,
      height: height * unit,
      x: -(originX + (min.x - box.min.x) * drawn) * scale,
      y: -(originY + (min.y - box.min.y) * drawn) * scale,
      scale,
    }
  })
}
