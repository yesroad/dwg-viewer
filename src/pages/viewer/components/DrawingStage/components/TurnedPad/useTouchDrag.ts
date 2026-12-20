import { useEffect, useRef, type PointerEvent } from 'react'
import { dragView, endDrag, startDrag } from '@/engine/input'
import type { Point } from '@/types/engine'
import { getDrag } from '@/utils/touchDrag'

// 요소를 돌린 각도까지 브라우저가 셈해 준, 요소 안에서의 자리
function getPoint({ nativeEvent }: PointerEvent): Point {
  return { x: nativeEvent.offsetX, y: nativeEvent.offsetY }
}

export function useTouchDrag() {
  const fingersRef = useRef(new Map<number, Point>())

  const handlePointerDown = (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    if (fingersRef.current.size === 0) startDrag()
    fingersRef.current.set(event.pointerId, getPoint(event))
  }

  const handlePointerMove = (event: PointerEvent) => {
    const fingers = fingersRef.current
    if (!fingers.has(event.pointerId)) return
    const before = [...fingers.values()]
    fingers.set(event.pointerId, getPoint(event))
    dragView(getDrag(before, [...fingers.values()]))
  }

  const handlePointerEnd = (event: PointerEvent) => {
    fingersRef.current.delete(event.pointerId)
    if (fingersRef.current.size === 0) endDrag()
  }

  // 손가락을 댄 채로 휴대폰을 가로로 들어 판이 사라질 때
  useEffect(() => endDrag, [])

  return {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerEnd,
    onPointerCancel: handlePointerEnd,
  }
}
