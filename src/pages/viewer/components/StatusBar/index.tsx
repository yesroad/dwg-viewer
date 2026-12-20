import type { ReactNode } from 'react'
import { CircleHalfIcon } from '@phosphor-icons/react'
import { BACKGROUND_LABEL } from '@/constants/background'
import { cursorPoint, zoomPercent } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'
import type { Background } from '@/types/engine'
import { formatCoordinate } from '@/utils/format'

type Props = {
  // 왼쪽 자리. 평소에는 배치 탭, 점을 받는 동안에는 안내
  leading: ReactNode
  background: Background
  isDisabled: boolean
  onBackgroundChange: (background: Background) => void
}

function CursorPoint() {
  const point = useEngineState(cursorPoint)
  if (!point) return null

  return (
    <span className="max-xl:hidden">
      X {formatCoordinate(point.x)}
      <span className="ml-3">Y {formatCoordinate(point.y)}</span>
    </span>
  )
}

function ZoomPercent() {
  return <span title="전체 보기를 100%로 본 배율">{useEngineState(zoomPercent)}%</span>
}

export function StatusBar({ leading, background, isDisabled, onBackgroundChange }: Props) {
  return (
    <>
      {leading}
      <div className="ml-auto flex shrink-0 items-center gap-3 pl-3 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
        <CursorPoint />
        <ZoomPercent />
        <label className="flex items-center gap-1">
          <CircleHalfIcon className="text-[15px]" />
          <select
            aria-label="배경"
            value={background}
            disabled={isDisabled}
            className="h-control cursor-pointer rounded-control bg-transparent px-1 text-foreground hover:bg-muted"
            onChange={(event) => onBackgroundChange(event.target.value as Background)}
          >
            {Object.entries(BACKGROUND_LABEL).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </>
  )
}
