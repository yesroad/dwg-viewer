import type { Region } from '@/types/engine'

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
