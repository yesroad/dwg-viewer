import { XIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { MEASURE_LABEL } from '@/constants/measure'
import { PAPER_UNIT } from '@/constants/unit'
import type { LengthUnit, Measurement } from '@/types/measure'
import { formatArea, formatLength } from '@/utils/format'
import { getArea, getDistance, isCrossed } from '@/utils/measure'
import { toPyeong, toSquareMeters } from '@/utils/unit'

type Props = {
  measurement: Measurement
  unit: LengthUnit
  // 커서를 따라 값이 계속 바뀌는 동안
  isLive: boolean
  onClear: () => void
}

const VALUE = 'text-3xl leading-none font-bold text-foreground'

function DistanceValue({ points, unit }: Pick<Measurement, 'points'> & { unit: LengthUnit }) {
  const { length, deltaX, deltaY } = getDistance(points)

  return (
    <>
      <span>
        <b className={VALUE}>{formatLength(length, unit)}</b> {unit}
      </span>
      <span className="max-lg:hidden">ΔX {formatLength(deltaX, unit)}</span>
      <span className="max-lg:hidden">ΔY {formatLength(deltaY, unit)}</span>
    </>
  )
}

function AreaValue({ points, unit }: Pick<Measurement, 'points'> & { unit: LengthUnit }) {
  if (isCrossed(points)) return <span>선이 엇갈려 잴 수 없어요</span>
  const squareMeters = toSquareMeters(getArea(points), unit)

  return (
    <>
      <span>
        <b className={VALUE}>{formatArea(squareMeters)}</b> ㎡
      </span>
      <span>{formatArea(toPyeong(squareMeters))}평</span>
    </>
  )
}

// 도면 위에 떠 있는 측정값
export function MeasurePill({ measurement, unit, isLive, onClear }: Props) {
  const { kind, points, isOnPaper } = measurement
  const Value = kind === 'distance' ? DistanceValue : AreaValue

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
        <Value points={points} unit={isOnPaper ? PAPER_UNIT : unit} />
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
