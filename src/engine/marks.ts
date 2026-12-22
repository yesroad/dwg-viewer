import {
  AcApDocManager,
  getMarkupStore,
  listLayoutMeasurements,
  markupCloudVertices,
  tessellateMarkupCloud,
  type AcApMarkupRecord,
  type AcApMeasurementRecord,
} from '@mlightcad/cad-simple-viewer'
import type { Point, Region } from '@/types/engine'
import type { MarkOptions } from '@/types/export'
import { describeMeasurement } from '@/utils/measure'
import { BADGE_FONT_SIZE, drawBadge } from './badge'
import { LINE_COLOR, readMeasurement } from './measure'

type Painter = {
  context: CanvasRenderingContext2D
  // 도면의 좌표를 그림의 픽셀로
  toImage: (point: Point) => Point
  // 화면의 1px이 그림에서 차지하는 픽셀
  scale: number
  // 화면에서 도면의 1만큼이 차지하는 px
  screenScale: number
}

// 아래 크기는 화면에서 보이는 px. 그림에는 화면보다 커진 배수만큼 키워 그림
const PEN_WIDTH = 1.5
const ARROW_SIZE = 12
// 구름의 물결 하나의 지름. 엔진이 화면에 그리는 값과 같음
const CLOUD_ARC = 8
const HIGHLIGHT_ALPHA = 0.28
const AREA_ALPHA = 0.12

function getCorners(from: Point, to: Point): Point[] {
  return [from, { x: to.x, y: from.y }, to, { x: from.x, y: to.y }]
}

function tracePath({ context, toImage }: Painter, points: Point[], isClosed: boolean) {
  const [first, ...rest] = points.map(toImage)
  context.beginPath()
  context.moveTo(first.x, first.y)
  for (const { x, y } of rest) context.lineTo(x, y)
  if (isClosed) context.closePath()
}

function strokePath(painter: Painter, points: Point[], color: string, isClosed: boolean) {
  const { context, scale } = painter
  tracePath(painter, points, isClosed)
  context.strokeStyle = color
  context.lineWidth = PEN_WIDTH * scale
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.stroke()
}

function fillPath(painter: Painter, points: Point[], color: string, alpha: number) {
  const { context } = painter
  tracePath(painter, points, true)
  context.fillStyle = color
  context.globalAlpha = alpha
  context.fill()
  context.globalAlpha = 1
}

// 끝이 to에 닿는 삼각형
function fillArrowHead({ context, scale }: Painter, from: Point, to: Point, color: string) {
  const size = ARROW_SIZE * scale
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

// 화면에서 도면의 1만큼이 차지하는 px
function getScreenScale(): number {
  const { curView } = AcApDocManager.instance
  const origin = curView.worldToScreen({ x: 0, y: 0 })
  const unit = curView.worldToScreen({ x: 1, y: 0 })
  return Math.hypot(unit.x - origin.x, unit.y - origin.y)
}

function drawMarkup(painter: Painter, { geometry, style, text }: AcApMarkupRecord) {
  const { context, toImage, scale } = painter
  const { color } = style
  switch (geometry.type) {
    case 'rect':
      strokePath(painter, getCorners(geometry.corner1, geometry.corner2), color, true)
      return
    case 'highlight': {
      const corners = getCorners(geometry.corner1, geometry.corner2)
      fillPath(painter, corners, color, HIGHLIGHT_ALPHA)
      strokePath(painter, corners, color, true)
      return
    }
    case 'circle': {
      const center = toImage(geometry.center)
      const edge = toImage({ x: geometry.center.x + geometry.radius, y: geometry.center.y })
      context.beginPath()
      context.arc(center.x, center.y, Math.hypot(edge.x - center.x, edge.y - center.y), 0, Math.PI * 2)
      context.strokeStyle = color
      context.lineWidth = PEN_WIDTH * scale
      context.stroke()
      return
    }
    case 'cloud': {
      const { curView } = AcApDocManager.instance
      const vertices = markupCloudVertices(geometry.corner1, geometry.corner2, curView, CLOUD_ARC / painter.screenScale)
      strokePath(painter, tessellateMarkupCloud(vertices), color, true)
      return
    }
    case 'line':
    case 'arrow':
      strokePath(painter, [geometry.start, geometry.end], color, false)
      if (geometry.type === 'arrow') fillArrowHead(painter, toImage(geometry.start), toImage(geometry.end), color)
      return
    case 'text':
      drawBadge(context, scale, toImage(geometry.position), text ?? '', color, style.fontSize ?? BADGE_FONT_SIZE)
      return
    // 설명선, 도장, 기호는 앱에서 만들지 않음
    default:
      return
  }
}

function drawMeasurement(painter: Painter, { geometry }: AcApMeasurementRecord, label: string | null) {
  const { context, toImage, scale } = painter
  if (geometry.type === 'distance') {
    const from = toImage(geometry.start)
    const to = toImage(geometry.end)
    strokePath(painter, [geometry.start, geometry.end], LINE_COLOR, false)
    fillArrowHead(painter, from, to, LINE_COLOR)
    fillArrowHead(painter, to, from, LINE_COLOR)
    if (label)
      drawBadge(context, scale, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, label, LINE_COLOR, BADGE_FONT_SIZE)
  }
  if (geometry.type === 'area') {
    fillPath(painter, geometry.points, LINE_COLOR, AREA_ALPHA)
    strokePath(painter, geometry.points, LINE_COLOR, true)
    const corners = geometry.points.map(toImage)
    const center = {
      x: corners.reduce((sum, { x }) => sum + x, 0) / corners.length,
      y: corners.reduce((sum, { y }) => sum + y, 0) / corners.length,
    }
    if (label) drawBadge(context, scale, center, label, LINE_COLOR, BADGE_FONT_SIZE)
  }
}

// 엔진은 마크업과 측정을 도면과 따로 화면 위의 판에 그려, 도면을 찍은 그림에는 들어가지 않음. 지금 배치의 것을 같은 모양으로 덧그림
export function drawMarks(
  context: CanvasRenderingContext2D,
  region: Region,
  scale: number,
  { unit, fitsRegion }: MarkOptions,
) {
  const { curView } = AcApDocManager.instance
  const toImage = (point: Point) => {
    const { x, y } = curView.worldToScreen(point)
    return { x: (x - region.x) * scale, y: (y - region.y) * scale }
  }
  // 범위가 화면보다 넓으면 그 범위를 화면에 맞춰 본 크기로 그림. 확대해 보던 중에 전체를 저장하면 선과 글이 확대한 배수만큼 작아지는 문제.
  // 화면에서 작게 보이던 도곽은 그대로 두면 펜 굵기와 글 상자가 장보다 커지는 문제
  const fitToView = Math.min(curView.width / region.width, curView.height / region.height)
  const fit = fitsRegion ? fitToView : Math.min(1, fitToView)
  const painter = { context, toImage, scale: scale / fit, screenScale: getScreenScale() * fit }
  const measurements = listLayoutMeasurements(curView)
  const shown = readMeasurement()
  // 측정값은 마지막에 잰 것에만 있음
  const label = shown && describeMeasurement(shown, unit)
  measurements.forEach((record, i) => drawMeasurement(painter, record, i === measurements.length - 1 ? label : null))
  for (const record of getMarkupStore().list()) {
    if (record.layoutId === curView.activeLayoutBtrId) drawMarkup(painter, record)
  }
}
