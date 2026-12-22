import { WHEEL_ZOOM_SPEED } from '@/constants/limits'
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

// 휠을 한 칸 굴렸을 때의 deltaY
const WHEEL_STEP = 100
// 트랙패드에서 두 손가락을 벌리고 모으면 Ctrl을 누른 휠로 들어오는데, 값이 휠보다 훨씬 작음
const PINCH_WHEEL_GAIN = 10

// 휠을 굴릴 때의 배율. 도면에서 엔진이 쓰는 계산과 같은 값
export function getWheelScale(deltaY: number, isPinch: boolean): number {
  // 진짜 Ctrl을 누르고 굴린 휠까지 열 배로 키우지 않도록 한 칸을 넘지 않게 함
  const pinched = Math.min(Math.max(deltaY * PINCH_WHEEL_GAIN, -WHEEL_STEP), WHEEL_STEP)
  return 0.95 ** ((WHEEL_ZOOM_SPEED * (isPinch ? pinched : deltaY)) / WHEEL_STEP)
}
