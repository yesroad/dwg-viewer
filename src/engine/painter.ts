import type { Point } from '@/types/engine'

export type Painter = {
  context: CanvasRenderingContext2D
  // 도면의 좌표를 그림의 픽셀로
  toImage: (point: Point) => Point
  // 화면의 1px이 그림에서 차지하는 픽셀
  scale: number
  // 화면에서 보이는 선 굵기(px)
  penWidth: number
}

// 화면에서 보이는 화살촉의 길이(px)
const ARROW_SIZE = 12

// 양 끝에 화살촉이 있는 선에서 화살촉 하나의 길이. 짧은 선에서는 화살촉이 선을 덮지 않게 줄인 값
export function getArrowSize(length: number): number {
  return Math.min(ARROW_SIZE, length / 3)
}

function tracePath({ context, toImage }: Painter, points: Point[], isClosed: boolean) {
  const [first, ...rest] = points.map(toImage)
  context.beginPath()
  context.moveTo(first.x, first.y)
  for (const { x, y } of rest) context.lineTo(x, y)
  if (isClosed) context.closePath()
}

export function strokePath(painter: Painter, points: Point[], color: string, isClosed: boolean): void {
  const { context, scale, penWidth } = painter
  tracePath(painter, points, isClosed)
  context.strokeStyle = color
  context.lineWidth = penWidth * scale
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.stroke()
}

export function fillPath(painter: Painter, points: Point[], color: string, alpha: number): void {
  const { context } = painter
  tracePath(painter, points, true)
  context.fillStyle = color
  context.globalAlpha = alpha
  context.fill()
  context.globalAlpha = 1
}

// 끝이 to에 닿는 삼각형. 두 점은 그림의 픽셀
export function fillArrowHead(
  { context, scale }: Painter,
  from: Point,
  to: Point,
  color: string,
  arrowSize = ARROW_SIZE,
): void {
  const size = arrowSize * scale
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const along = { x: ((to.x - from.x) / length) * size, y: ((to.y - from.y) / length) * size }
  const side = { x: -along.y * 0.45, y: along.x * 0.45 }
  context.beginPath()
  context.moveTo(to.x, to.y)
  context.lineTo(to.x - along.x + side.x, to.y - along.y + side.y)
  context.lineTo(to.x - along.x - side.x, to.y - along.y - side.y)
  context.closePath()
  context.fillStyle = color
  context.fill()
}

// 이은 선과, 구간마다 양 끝의 화살촉
export function strokeSegments(painter: Painter, points: Point[], color: string): void {
  strokePath(painter, points, color, false)
  const spots = points.map(painter.toImage)
  spots.slice(1).forEach((to, i) => {
    const from = spots[i]
    const arrowSize = getArrowSize(Math.hypot(to.x - from.x, to.y - from.y) / painter.scale)
    fillArrowHead(painter, from, to, color, arrowSize)
    fillArrowHead(painter, to, from, color, arrowSize)
  })
}
