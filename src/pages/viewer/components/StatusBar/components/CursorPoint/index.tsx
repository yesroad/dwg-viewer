import { cursorPoint } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'
import { formatCoordinate } from '@/utils/format'

export function CursorPoint() {
  const point = useEngineState(cursorPoint)
  if (!point) return null

  return (
    <span className="max-xl:hidden">
      X {formatCoordinate(point.x)}
      <span className="ml-3">Y {formatCoordinate(point.y)}</span>
    </span>
  )
}
