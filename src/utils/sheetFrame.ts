import { SHEET_MIN_SIZE_RATIO, SHEET_RATIO_MAX, SHEET_RATIO_MIN } from '@/constants/limits'
import type { Box, Point } from '@/types/engine'

export type PolylineShape = { points: Point[]; bulges: number[]; isClosed: boolean }

// 좌표의 크기에 견준 허용 오차. 도면 좌표가 수십만이어도 소수점 끝의 차이는 같은 값으로 봄
const TOLERANCE = 1e-6

function isSame(a: number, b: number, size: number) {
  return Math.abs(a - b) <= size * TOLERANCE
}

// 끝점을 처음 점과 같게 찍어 닫은 폴리선은 꼭짓점이 5개
function getCorners({ points, isClosed }: PolylineShape, size: number): Point[] | undefined {
  const [first] = points
  const last = points.at(-1)
  const isRepeated = points.length === 5 && last && isSame(first.x, last.x, size) && isSame(first.y, last.y, size)
  if (points.length === 4 && isClosed) return points
  if (isRepeated) return points.slice(0, 4)
  return undefined
}

function getBox(points: Point[]): Box {
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  return { min: { x: Math.min(...xs), y: Math.min(...ys) }, max: { x: Math.max(...xs), y: Math.max(...ys) } }
}

const getWidth = ({ min, max }: Box) => max.x - min.x
const getHeight = ({ min, max }: Box) => max.y - min.y
const getLongSide = (box: Box) => Math.max(getWidth(box), getHeight(box))

// 축에 맞는 직사각형이고 용지 비율이면 그 범위
export function toSheetBox(shape: PolylineShape): Box | undefined {
  if (shape.points.length === 0 || shape.bulges.some((bulge) => bulge !== 0)) return undefined
  const box = getBox(shape.points)
  const size = getLongSide(box)
  const corners = getCorners(shape, size)
  if (!corners || size === 0) return undefined
  // 변마다 x나 y 하나가 같아야 축에 맞음
  const isAxisAligned = corners.every((corner, i) => {
    const next = corners[(i + 1) % 4]
    return isSame(corner.x, next.x, size) !== isSame(corner.y, next.y, size)
  })
  const ratio = size / Math.min(getWidth(box), getHeight(box))
  return isAxisAligned && ratio >= SHEET_RATIO_MIN && ratio <= SHEET_RATIO_MAX ? box : undefined
}

function contains(outer: Box, inner: Box) {
  const size = getLongSide(outer)
  return (
    inner.min.x >= outer.min.x - size * TOLERANCE &&
    inner.min.y >= outer.min.y - size * TOLERANCE &&
    inner.max.x <= outer.max.x + size * TOLERANCE &&
    inner.max.y <= outer.max.y + size * TOLERANCE
  )
}

// 위의 줄부터, 한 줄 안에서는 왼쪽부터. 세로 가운데가 그 줄의 첫 도곽 높이 안에 들면 같은 줄
function sortInReadingOrder(boxes: Box[]): Box[] {
  const rows: Box[][] = []
  for (const box of boxes.toSorted((a, b) => b.max.y - a.max.y)) {
    const middle = (box.min.y + box.max.y) / 2
    const row = rows.find(([first]) => middle >= first.min.y && middle <= first.max.y)
    if (row) row.push(box)
    else rows.push([box])
  }
  return rows.flatMap((row) => row.toSorted((a, b) => a.min.x - b.min.x))
}

// 도면 속 폴리선에서 도곽을 골라 읽는 순서로. 겹선 도곽의 안쪽 선과 도곽 속의 칸은 바깥 도곽 하나로 셈
export function findSheetFrames(shapes: PolylineShape[]): Box[] {
  const boxes = shapes.map(toSheetBox).filter((box) => box !== undefined)
  const largest = Math.max(0, ...boxes.map(getLongSide))
  const outermost = boxes.filter(
    (box, i) =>
      getLongSide(box) >= largest * SHEET_MIN_SIZE_RATIO &&
      !boxes.some((other, j) => j !== i && contains(other, box) && (!contains(box, other) || j < i)),
  )
  return sortInReadingOrder(outermost)
}
