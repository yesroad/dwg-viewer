import { useEffect, useEffectEvent, useRef, type PointerEvent } from 'react'
import type { Drag, Point } from '@/types/engine'
import { getDrag, getWheelScale } from '@/utils/touchDrag'

export type DragActions = {
  onDrag: (drag: Drag) => void
  onDragStart?: () => void
  onDragEnd?: () => void
}

// 요소를 돌린 각도까지 브라우저가 셈해 준, 요소 안에서의 자리
function getPoint({ offsetX, offsetY }: MouseEvent): Point {
  return { x: offsetX, y: offsetY }
}

export function useDragPad({ onDrag, onDragStart, onDragEnd }: DragActions) {
  const padRef = useRef<HTMLDivElement>(null)
  const fingersRef = useRef(new Map<number, Point>())

  const handlePointerDown = ({ currentTarget, pointerId, nativeEvent }: PointerEvent) => {
    currentTarget.setPointerCapture(pointerId)
    if (fingersRef.current.size === 0) onDragStart?.()
    fingersRef.current.set(pointerId, getPoint(nativeEvent))
  }

  const handlePointerMove = ({ pointerId, nativeEvent }: PointerEvent) => {
    const fingers = fingersRef.current
    if (!fingers.has(pointerId)) return
    const before = [...fingers.values()]
    fingers.set(pointerId, getPoint(nativeEvent))
    onDrag(getDrag(before, [...fingers.values()]))
  }

  const handlePointerEnd = ({ pointerId }: PointerEvent) => {
    fingersRef.current.delete(pointerId)
    if (fingersRef.current.size === 0) onDragEnd?.()
  }

  const handleWheel = useEffectEvent((event: WheelEvent) => {
    event.preventDefault()
    const point = getPoint(event)
    onDrag({ from: point, to: point, scale: getWheelScale(event.deltaY, event.ctrlKey) })
  })

  // 손가락을 댄 채로 휴대폰을 가로로 들어 판이 사라질 때
  const handleUnmount = useEffectEvent(() => onDragEnd?.())

  // React의 onWheel은 passive라서, 트랙패드로 확대할 때 브라우저가 화면 전체를 키우는 것을 막지 못함
  useEffect(() => {
    const pad = padRef.current
    pad?.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      pad?.removeEventListener('wheel', handleWheel)
      handleUnmount()
    }
  }, [])

  return {
    ref: padRef,
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerEnd,
    onPointerCancel: handlePointerEnd,
  }
}
