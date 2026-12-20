import type { Drag, Point } from '@/types/engine'

function getMiddle([a, b = a]: Point[]): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

// 한 손가락이면 1. 배율을 나눗셈으로 구하므로 0이 되지 않게 함
function getGap([a, b = a]: Point[]): number {
  return Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1)
}

// 손가락이 before에서 after로 움직일 때 도면이 따라갈 움직임. 순서대로 앞의 두 손가락만 봄
export function getDrag(before: Point[], after: Point[]): Drag {
  return { from: getMiddle(before), to: getMiddle(after), scale: getGap(after) / getGap(before) }
}
