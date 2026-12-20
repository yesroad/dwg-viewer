import type { Point } from '@/types/engine'

export function getDistance([from, to]: Point[]) {
  const deltaX = to.x - from.x
  const deltaY = to.y - from.y
  return { length: Math.hypot(deltaX, deltaY), deltaX, deltaY }
}

// 좌표를 첫 점에서 잰 값으로 바꿔 곱하는 것은, 측량 도면처럼 원점에서 먼 곳에서는 곱이 너무 커져 작은 자리가 잘리기 때문
export function getArea(points: Point[]): number {
  const [origin] = points
  const doubled = points.reduce((sum, { x, y }, i) => {
    const next = points[(i + 1) % points.length]
    return sum + (x - origin.x) * (next.y - origin.y) - (next.x - origin.x) * (y - origin.y)
  }, 0)
  return Math.abs(doubled) / 2
}

// 세 점이 왼쪽으로 꺾이면 1, 오른쪽으로 꺾이면 -1, 한 줄이면 0
function getTurn(a: Point, b: Point, c: Point): number {
  return Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
}

function isEdgeCrossed([a, b]: Point[], [c, d]: Point[]): boolean {
  return getTurn(a, b, c) * getTurn(a, b, d) < 0 && getTurn(c, d, a) * getTurn(c, d, b) < 0
}

// 둘레의 선이 서로 엇갈리는지. 엇갈리면 겹친 쪽이 빠져 면적이 작게 나옴
export function isCrossed(points: Point[]): boolean {
  const edges = points.map((from, i) => [from, points[(i + 1) % points.length]])
  return edges.some((edge, i) => edges.slice(i + 1).some((other) => isEdgeCrossed(edge, other)))
}

// 마지막 점에서 다음 점으로 이은 선이 앞에 그은 선을 가로지르는지
export function isCrossing(points: Point[], next: Point): boolean {
  const edges = points.slice(1).map((to, i) => [points[i], to])
  return edges.some((edge) => isEdgeCrossed(edge, [points[points.length - 1], next]))
}
