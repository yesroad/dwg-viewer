import {
  AcApDocManager,
  getMarkupStore,
  listLayoutMeasurements,
  type AcApMarkupRecord,
  type AcApMeasurementRecord,
} from '@mlightcad/cad-simple-viewer'
import type { Point, Region } from '@/types/engine'
import { getPointsRegion, unionRegions } from '@/utils/region'
import { BADGE_FONT_SIZE, getBadgeSize } from './badge'

type ToScreen = (point: Point) => Point

// 글 상자는 도면이 아닌 화면의 크기로 그려 네 귀퉁이를 화면에서 셈
function getMarkupPoints({ geometry, style, text }: AcApMarkupRecord, toScreen: ToScreen, growth: number): Point[] {
  switch (geometry.type) {
    case 'rect':
    case 'highlight':
    case 'cloud':
      return [geometry.corner1, geometry.corner2].map(toScreen)
    case 'circle': {
      const { center, radius } = geometry
      return [
        { x: center.x - radius, y: center.y - radius },
        { x: center.x + radius, y: center.y + radius },
      ].map(toScreen)
    }
    case 'line':
    case 'arrow':
      return [geometry.start, geometry.end].map(toScreen)
    case 'text': {
      const { x, y } = toScreen(geometry.position)
      const { width, height } = getBadgeSize(text ?? '', style.fontSize ?? BADGE_FONT_SIZE)
      const halfX = (width / 2) * growth
      const halfY = (height / 2) * growth
      return [
        { x: x - halfX, y: y - halfY },
        { x: x + halfX, y: y + halfY },
      ]
    }
    // 설명선, 도장, 기호는 앱에서 만들지 않음
    default:
      return []
  }
}

// 앱이 그리는 측정은 거리와 면적뿐
function getMeasurementPoints({ geometry }: AcApMeasurementRecord): Point[] {
  if (geometry.type === 'distance') return [geometry.start, geometry.end]
  if (geometry.type === 'area') return geometry.points
  return []
}

// 지금 배치의 마크업과 측정이 하나씩 화면에서 차지하는 범위. growth는 글 상자를 화면보다 크게 그리는 배수
export function getMarkRegions(growth: number): Region[] {
  const { curView } = AcApDocManager.instance
  const toScreen: ToScreen = (point) => curView.worldToScreen(point)
  const markups = getMarkupStore()
    .list()
    .filter(({ layoutId }) => layoutId === curView.activeLayoutBtrId)
  return [
    ...markups.map((record) => getMarkupPoints(record, toScreen, growth)),
    ...listLayoutMeasurements(curView).map((record) => getMeasurementPoints(record).map(toScreen)),
  ].flatMap((points) => getPointsRegion(points) ?? [])
}

// 모두 감싸는 범위
export function getMarksRegion(growth: number): Region | undefined {
  const regions = getMarkRegions(growth)
  return regions.length > 0 ? regions.reduce(unionRegions) : undefined
}
