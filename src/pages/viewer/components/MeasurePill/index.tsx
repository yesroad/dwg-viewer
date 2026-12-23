import { XIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { MEASURE_LABEL } from '@/constants/measure'
import { PAPER_UNIT } from '@/constants/unit'
import type { LengthUnit, Measurement } from '@/types/measure'
import { AreaValue } from './components/AreaValue'
import { DistanceValue } from './components/DistanceValue'
import { PathValue } from './components/PathValue'

type Props = {
  measurement: Measurement
  unit: LengthUnit
  // 커서를 따라 값이 계속 바뀌는 동안
  isLive: boolean
  onClear: () => void
}

const VALUES = { distance: DistanceValue, path: PathValue, area: AreaValue }

// 도면 위에 떠 있는 측정값
export function MeasurePill({ measurement, unit, isLive, onClear }: Props) {
  const { kind, points, isOnPaper } = measurement
  const Value = VALUES[kind]

  return (
    <output
      aria-label="측정값"
      aria-live={isLive ? 'off' : 'polite'}
      className={cn(
        'flex min-h-button items-center gap-3 rounded-[calc(var(--spacing-button)/2)] border bg-background pl-5 text-sm text-muted-foreground tabular-nums shadow-md',
        isLive && 'pr-5',
      )}
    >
      <span className="shrink-0 font-medium">{isOnPaper ? `용지 ${MEASURE_LABEL[kind]}` : MEASURE_LABEL[kind]}</span>
      {/* 휴대폰에서 넓은 면적을 재면 한 줄에 다 들어가지 않음 */}
      <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 py-1.5">
        <Value points={points} unit={isOnPaper ? PAPER_UNIT : unit} isLive={isLive} />
      </span>
      {!isLive && (
        <button
          type="button"
          aria-label="측정 지우기"
          className="pointer-events-auto -my-px -ml-2 grid size-button shrink-0 cursor-pointer place-items-center rounded-full text-[16px] -outline-offset-2 hover:text-foreground"
          onClick={onClear}
        >
          <XIcon />
        </button>
      )}
    </output>
  )
}
