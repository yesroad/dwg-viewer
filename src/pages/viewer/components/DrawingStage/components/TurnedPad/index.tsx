import { useTouchDrag } from './useTouchDrag'

// 돌려 보는 동안 엔진 대신 손가락을 받는 판. 엔진은 화면이 돌아간 것을 몰라, 도면이 손가락과 직각으로 움직이는 문제
export function TurnedPad() {
  return <div className="absolute inset-0 touch-none" {...useTouchDrag()} />
}
