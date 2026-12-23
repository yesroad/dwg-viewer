import type { Point } from '@/types/engine'

// 엔진의 글 상자와 같은 모양
const BADGE = { paddingX: 14, paddingY: 3, border: 1, lineHeight: 1.2 }
const BADGE_BACKGROUND = 'rgba(255, 255, 255, 0.95)'
export const BADGE_FONT_SIZE = 13

type BadgeSize = { width: number; height: number; unit: number }

// scale은 화면의 1px이 그림에서 차지하는 픽셀
function measureBadge(context: CanvasRenderingContext2D, text: string, fontSize: number, scale: number): BadgeSize {
  const em = fontSize * scale
  const unit = em / BADGE_FONT_SIZE
  // 화면과 같은 글꼴. 한글이 든 글꼴은 앱 안에 있어 따로 받지 않음
  context.font = `500 ${em}px ${getComputedStyle(document.body).fontFamily}`
  return {
    width: context.measureText(text).width + 2 * (BADGE.paddingX + BADGE.border) * unit,
    height: em * BADGE.lineHeight + 2 * (BADGE.paddingY + BADGE.border) * unit,
    unit,
  }
}

// 화면에서 글 상자가 차지하는 크기(px)
export function getBadgeSize(text: string, fontSize: number): BadgeSize {
  const context = document.createElement('canvas').getContext('2d')
  if (!context) throw new Error('이 브라우저에서는 이미지를 만들 수 없어요.')
  return measureBadge(context, text, fontSize, 1)
}

// 글 상자의 왼쪽 위와 오른쪽 아래. scale은 화면의 1px이 차지하는 픽셀
export function getBadgeCorners({ x, y }: Point, text: string, fontSize: number, scale: number): Point[] {
  const { width, height } = getBadgeSize(text, fontSize)
  const halfX = (width / 2) * scale
  const halfY = (height / 2) * scale
  return [
    { x: x - halfX, y: y - halfY },
    { x: x + halfX, y: y + halfY },
  ]
}

export function drawBadge(
  context: CanvasRenderingContext2D,
  scale: number,
  center: Point,
  text: string,
  color: string,
  fontSize: number,
) {
  const { width, height, unit } = measureBadge(context, text, fontSize, scale)
  const left = center.x - width / 2
  const top = center.y - height / 2

  context.beginPath()
  context.roundRect(left, top, width, height, height / 2)
  context.fillStyle = BADGE_BACKGROUND
  context.fill()
  context.lineWidth = BADGE.border * unit
  context.strokeStyle = color
  context.stroke()
  context.fillStyle = color
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(text, center.x, center.y)
}
