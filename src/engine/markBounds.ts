import { AcApDocManager, getMarkupStore, type AcApMarkupRecord } from '@mlightcad/cad-simple-viewer'
import type { Point, Region } from '@/types/engine'
import type { LengthUnit } from '@/types/measure'
import { getPointsRegion, unionRegions } from '@/utils/region'
import { BADGE_FONT_SIZE, getBadgeCorners } from './badge'
import { getMeasurementSpots } from './measureMarks'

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
    case 'text':
      return getBadgeCorners(toScreen(geometry.position), text ?? '', style.fontSize ?? BADGE_FONT_SIZE, growth)
    // 설명선, 도장, 기호는 앱에서 만들지 않음
    default:
      return []
  }
}

// 지금 배치의 마크업과 측정이 하나씩 화면에서 차지하는 범위. 측정값은 이 단위로 적고, growth는 글 상자를 화면보다 크게 그리는 배수
export function getMarkRegions(unit: LengthUnit, growth: number): Region[] {
  const { curView } = AcApDocManager.instance
  const toScreen: ToScreen = (point) => curView.worldToScreen(point)
  const markups = getMarkupStore()
    .list()
    .filter(({ layoutId }) => layoutId === curView.activeLayoutBtrId)
  return [
    ...markups.map((record) => getMarkupPoints(record, toScreen, growth)),
    getMeasurementSpots(toScreen, unit, growth),
  ].flatMap((points) => getPointsRegion(points) ?? [])
}

// 모두 감싸는 범위
export function getMarksRegion(unit: LengthUnit, growth: number): Region | undefined {
  const regions = getMarkRegions(unit, growth)
  return regions.length > 0 ? regions.reduce(unionRegions) : undefined
}
