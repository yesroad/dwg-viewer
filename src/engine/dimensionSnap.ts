import { AcDbBlockReference, AcDbDimension } from '@mlightcad/data-model'
import { getDistance } from '@/utils/measure'

type Snap = Parameters<AcDbDimension['subGetOsnapPoints']>[1]
type DimensionEnd = { end: Snap; reach: number }

// 치수선은 끝에 놓인 점의 크기만큼 앞에서 잘려 있음. 그 자리까지 넣는 여유
const REACH_MARGIN = 1.01

// 치수의 선과 글은 숨은 블록 하나에 그려져 있고, 그 안에 또 놓인 블록은 치수선 끝의 점(도트)이나 사선
function listParts(dimension: AcDbDimension, blockId?: string | null) {
  const block = dimension['getDimBlockTableRecord'](blockId)
  return block ? [...block.newIterator()] : []
}

function listEnds(dimension: AcDbDimension): DimensionEnd[] {
  const transform = dimension['getFullDimBlockTransform']()
  return listParts(dimension)
    .filter((part) => part instanceof AcDbBlockReference)
    .map(({ position, scaleFactors }) => ({
      end: position.clone().applyMatrix4(transform),
      reach: Math.abs(scaleFactors.x) * REACH_MARGIN,
    }))
}

function pullToEnd(point: Snap, ends: DimensionEnd[]): Snap {
  const [nearest] = ends
    .map(({ end, reach }) => ({ end, reach, gap: getDistance([end, point]).length }))
    .filter(({ gap, reach }) => gap <= reach)
    .toSorted((a, b) => a.gap - b.gap)
  return nearest?.end ?? point
}

// 엔진은 치수선 끝에 그린 점의 가장자리, 그 앞에서 잘린 치수선, 점의 테두리와 다른 선의 교차점에 붙음. 치수선의 끝을 눌러도 치수에 적힌 값과 다르게 재는 문제
export function setupDimensionSnap(): void {
  const { subGetOsnapPoints, subGetIntersectCurves } = AcDbDimension.prototype

  AcDbDimension.prototype.subGetOsnapPoints = function (mode, pickPoint, lastPoint, snapPoints, gsMark) {
    const points: Snap[] = []
    subGetOsnapPoints.call(this, mode, pickPoint, lastPoint, points, gsMark)
    const ends = listEnds(this)
    snapPoints.push(...points.map((point) => pullToEnd(point, ends)))
  }

  AcDbDimension.prototype.subGetIntersectCurves = function () {
    const { dimBlockId } = this.resolveAnnotativePresentation()
    const isEndMark = listParts(this, dimBlockId).flatMap((part) =>
      part.subGetIntersectCurves().map(() => part instanceof AcDbBlockReference),
    )
    return subGetIntersectCurves.call(this).filter((_curve, i) => !isEndMark[i])
  }
}
