import type { AcTrSpatialIndexBBox } from '@mlightcad/cad-simple-viewer'

export type Box = AcTrSpatialIndexBBox
export type Item = Box & { id: string }
// 같은 블록을 여러 곳에 놓은 것. 블록의 상자를 같이 쓰고 놓인 자리만 따로 둠
export type SharedParts = { boxes: readonly Item[]; matrix: { elements: ArrayLike<number> } }

// 누른 자리에 닿은 것이 많으면 가까운 것부터 이만큼만 돌려줌. 스냅은 가장 가까운 점 하나만 쓰는데, 100MB 도면을 멀리서 보면 20px 안에 객체 3만 개가 들어와 커서를 옮길 때마다 몇 초씩 멈춤
const NEAR_COUNT = 100

export function isCrossing(a: Box, b: Box): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY
}

export function getUnion(boxes: readonly Box[]): Box {
  return boxes.reduce((a, b) => ({
    minX: Math.min(a.minX, b.minX),
    minY: Math.min(a.minY, b.minY),
    maxX: Math.max(a.maxX, b.maxX),
    maxY: Math.max(a.maxY, b.maxY),
  }))
}

// 그린 것이 없는 부분은 상자가 무한대로 나옴
export function isDrawn({ minX, minY, maxX, maxY }: Box): boolean {
  return Number.isFinite(minX + minY + maxX + maxY)
}

export function moveBox({ minX, minY, maxX, maxY }: Box, { elements: e }: SharedParts['matrix']): Box {
  return {
    minX: Math.min(e[0] * minX, e[0] * maxX) + Math.min(e[4] * minY, e[4] * maxY) + e[12],
    minY: Math.min(e[1] * minX, e[1] * maxX) + Math.min(e[5] * minY, e[5] * maxY) + e[13],
    maxX: Math.max(e[0] * minX, e[0] * maxX) + Math.max(e[4] * minY, e[4] * maxY) + e[12],
    maxY: Math.max(e[1] * minX, e[1] * maxX) + Math.max(e[5] * minY, e[5] * maxY) + e[13],
  }
}

// 이름이 겹치는 부분에는 엔진의 규칙대로 뒤에 번호를 붙임. 엔진이 이 번호로 같은 객체의 몇 번째 부분인지 앎
export function numberParts(parts: Item[]): Item[] {
  const counts = new Map<string, number>()
  return parts.map((part) => {
    if (!part.id) return part
    const count = counts.get(part.id) ?? 0
    counts.set(part.id, count + 1)
    return count === 0 ? part : { ...part, id: `${part.id}#${count}` }
  })
}

const sharedLists = new WeakMap<SharedParts['boxes'], Item[]>()

// 부분이 2만 개인 블록을 누를 때마다 번호를 다시 붙이지 않게 적어 둠
export function listSharedParts({ boxes }: SharedParts): Item[] {
  const listed = sharedLists.get(boxes)
  if (listed) return listed
  const parts = numberParts(boxes.filter(isDrawn))
  sharedLists.set(boxes, parts)
  return parts
}

// 누른 자리(area의 가운데)에서 가까운 것부터 NEAR_COUNT개. 누른 자리를 덮은 것은 세지 않고 모두 남김: 큰 객체가 많이 겹친 자리에서 바로 옆의 선이 빠지지 않게 함
export function keepNear<T extends Box>(items: T[], area: Box): T[] {
  if (items.length <= NEAR_COUNT) return items
  const x = (area.minX + area.maxX) / 2
  const y = (area.minY + area.maxY) / 2
  const getGap = ({ minX, minY, maxX, maxY }: Box) => Math.max(minX - x, x - maxX, minY - y, y - maxY, 0)
  const gaps = Float64Array.from(items, getGap).filter((gap) => gap > 0)
  if (gaps.length <= NEAR_COUNT) return items
  const reach = gaps.toSorted()[NEAR_COUNT - 1]
  return items.filter((item) => getGap(item) <= reach)
}
