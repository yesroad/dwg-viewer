import {
  AcApDocManager,
  getMarkupStore,
  markupCloudVertices,
  tessellateMarkupCloud,
  type AcApMarkupRecord,
} from '@mlightcad/cad-simple-viewer'
import type { Point, Region } from '@/types/engine'
import type { MarkOptions } from '@/types/export'
import { BADGE_FONT_SIZE, drawBadge } from './badge'
import { drawMeasurement } from './measureMarks'
import { fillArrowHead, fillPath, strokePath, type Painter } from './painter'

type MarkPainter = Painter & {
  // 화면에서 도면의 1만큼이 차지하는 px
  screenScale: number
}

const PEN_WIDTH = 1.5
// 구름의 물결 하나의 지름. 엔진이 화면에 그리는 값과 같음
const CLOUD_ARC = 8
const HIGHLIGHT_ALPHA = 0.28

function getCorners(from: Point, to: Point): Point[] {
  return [from, { x: to.x, y: from.y }, to, { x: from.x, y: to.y }]
}

// 화면에서 도면의 1만큼이 차지하는 px
function getScreenScale(): number {
  const { curView } = AcApDocManager.instance
  const origin = curView.worldToScreen({ x: 0, y: 0 })
  const unit = curView.worldToScreen({ x: 1, y: 0 })
  return Math.hypot(unit.x - origin.x, unit.y - origin.y)
}

function drawMarkup(painter: MarkPainter, { geometry, style, text }: AcApMarkupRecord) {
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
      context.lineWidth = painter.penWidth * scale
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
  const painter = {
    context,
    toImage,
    scale: scale / fit,
    penWidth: PEN_WIDTH,
    screenScale: getScreenScale() * fit,
  }
  drawMeasurement(painter, unit)
  for (const record of getMarkupStore().list()) {
    if (record.layoutId === curView.activeLayoutBtrId) drawMarkup(painter, record)
  }
}
