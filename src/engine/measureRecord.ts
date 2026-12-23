import {
  acapFitOverlayCanvasToView,
  AcApDocManager,
  commitMeasurementGroup,
  MEASUREMENT_LAYER,
  MEASUREMENT_LINE_WEIGHT,
  newMeasureOverlayId,
  placeMeasurementRecord,
  type AcApMeasurementDistanceGeometry,
  type AcApMeasurementGeometry,
  type AcApMeasurementRecord,
} from '@mlightcad/cad-simple-viewer'
import { AcTrHtmlCanvasOverlay, AcTrHtmlGroup } from '@mlightcad/three-renderer'
import type { Point } from '@/types/engine'
import type { MeasuredShape } from '@/types/measure'
import { BADGE_FONT_SIZE } from './badge'
import { strokeSegments } from './painter'

// 엔진의 기록에는 꺾인 경로가 없어 거리에 지나온 점을 더한 모양
type PathGeometry = AcApMeasurementDistanceGeometry & { points: Point[] }

// 검은 바탕과 흰 바탕 어느 쪽에서도 보이는 파랑. engine.css의 --ml-ui-canvas-line과 같은 값
export const LINE_COLOR = '#3b82f6'

function isPath(geometry: AcApMeasurementGeometry): geometry is PathGeometry {
  return geometry.type === 'distance' && 'points' in geometry
}

// 앱이 남기는 측정은 거리, 연속 거리, 면적뿐
export function readShape({ geometry }: AcApMeasurementRecord): MeasuredShape | null {
  if (isPath(geometry)) return { kind: 'path', points: geometry.points }
  if (geometry.type === 'distance') return { kind: 'distance', points: [geometry.start, geometry.end] }
  if (geometry.type === 'area') return { kind: 'area', points: geometry.points }
  return null
}

// 엔진은 연속 거리를 구간마다 거리 하나로 남기고, 하나마다 화면만 한 판을 만들어 그림. 꺾인 곳이 많으면 휴대폰의 메모리를 많이 써서 경로 전체를 판 하나에 그림
export function placePath(picked: Point[], layoutId = AcApDocManager.instance.curView.activeLayoutBtrId): void {
  const { curView } = AcApDocManager.instance
  const { viewChanged } = curView.events
  const id = newMeasureOverlayId('path')
  const points = picked.map(({ x, y }) => ({ x, y }))
  const geometry: PathGeometry = { type: 'distance', start: points[0], end: points[points.length - 1], points }

  const overlay = new AcTrHtmlCanvasOverlay({
    id: `${id}-canvas`,
    container: curView.container,
    layer: MEASUREMENT_LAYER,
    layoutId,
  })
  const toImage = (point: Point) => curView.worldToScreen(point)
  const paint = () => {
    const context = acapFitOverlayCanvasToView(overlay.canvas, curView)
    // 엔진이 거리를 그리는 것과 같은 굵기
    if (context) strokeSegments({ context, toImage, scale: 1, penWidth: 1 }, points, LINE_COLOR)
  }
  paint()
  viewChanged.addEventListener(paint)

  const group = new AcTrHtmlGroup({ id, layer: MEASUREMENT_LAYER, layoutId }).addCanvas(overlay)
  commitMeasurementGroup(curView, group, {
    snapshot: {
      id,
      type: 'distance',
      layoutId,
      style: { color: LINE_COLOR, lineWeight: MEASUREMENT_LINE_WEIGHT, fontSize: BADGE_FONT_SIZE },
      geometry,
    },
    dispose: () => viewChanged.removeEventListener(paint),
  })
}

export function placeRecord(record: AcApMeasurementRecord): void {
  const { curView, curDocument } = AcApDocManager.instance
  const shape = readShape(record)
  if (shape?.kind === 'path') placePath(shape.points, record.layoutId)
  else placeMeasurementRecord(curView, curDocument.database, record)
}
