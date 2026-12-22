import type { Point, Region } from '@/types/engine'

// 둘레에 긴 변의 비율만큼 여백을 더한 범위
export function addMargin({ x, y, width, height }: Region, ratio: number): Region {
  const margin = Math.max(width, height) * ratio
  return { x: x - margin, y: y - margin, width: width + margin * 2, height: height + margin * 2 }
}

// 두 범위가 겹치는 부분. 떨어져 있으면 undefined
export function intersectRegions(a: Region, b: Region): Region | undefined {
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  const width = Math.min(a.x + a.width, b.x + b.width) - x
  const height = Math.min(a.y + a.height, b.y + b.height) - y
  return width > 0 && height > 0 ? { x, y, width, height } : undefined
}

// 두 범위가 닿거나 겹치는지. 수평선처럼 두께가 0인 범위도 셈
export function touchesRegion(a: Region, b: Region): boolean {
  return a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height
}

// 점들을 모두 감싸는 범위. 점이 없으면 undefined
export function getPointsRegion(points: Point[]): Region | undefined {
  if (points.length === 0) return undefined
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
}

// 두 범위를 모두 감싸는 범위
export function unionRegions(a: Region, b: Region): Region {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  const width = Math.max(a.x + a.width, b.x + b.width) - x
  const height = Math.max(a.y + a.height, b.y + b.height) - y
  return { x, y, width, height }
}
