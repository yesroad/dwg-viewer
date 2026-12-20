import { FOUND_LETTER_PX } from '@/constants/limits'
import type { Box } from '@/types/engine'

type Options = {
  textBox: Box
  letterHeight: number
  // 도면 영역의 크기와, 그 오른쪽에서 서랍이 가린 폭(px)
  canvas: { width: number; height: number }
  coveredWidth: number
  // 전체 보기에서 화면 1px이 도면에서 차지하는 길이
  fittedPixelSize: number
}

// 찾은 문자를 가려지지 않은 자리의 한가운데에 놓는 화면의 범위. 글자가 읽히면서 둘레도 보이는 배율로 맞추되, 긴 문자는 다 보일 때까지 줄이고 전체 보기보다 작아지지는 않게 함
export function getTextView({ textBox, letterHeight, canvas, coveredWidth, fittedPixelSize }: Options): Box {
  const { min, max } = textBox
  const visibleWidth = canvas.width - coveredWidth
  const pixelSize = Math.min(
    fittedPixelSize,
    Math.max(
      letterHeight / FOUND_LETTER_PX,
      (max.x - min.x + letterHeight * 2) / visibleWidth,
      (max.y - min.y + letterHeight * 2) / canvas.height,
    ),
  )
  const left = (min.x + max.x - visibleWidth * pixelSize) / 2
  const bottom = (min.y + max.y - canvas.height * pixelSize) / 2
  return {
    min: { x: left, y: bottom },
    max: { x: left + canvas.width * pixelSize, y: bottom + canvas.height * pixelSize },
  }
}
