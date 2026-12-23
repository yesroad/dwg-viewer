import { cn } from 'cn'
import { LIVE_SEGMENT_COUNT } from '@/constants/limits'
import type { LengthUnit, Measurement } from '@/types/measure'
import { formatLength } from '@/utils/format'
import { getPathLength, getSegmentLengths } from '@/utils/measure'
import { MainValue } from '../MainValue'
import { usePathValue } from './usePathValue'

type Props = Pick<Measurement, 'points'> & { unit: LengthUnit; isLive: boolean }

export function PathValue({ points, unit, isLive }: Props) {
  const { listRef, isListCut } = usePathValue()

  const segments = getSegmentLengths(points).map((length) => formatLength(length, unit))
  // 재는 동안에는 방금 잰 구간만
  const shown =
    isLive && segments.length > LIVE_SEGMENT_COUNT ? ['…', ...segments.slice(-LIVE_SEGMENT_COUNT)] : segments

  return (
    <>
      <MainValue value={formatLength(getPathLength(points), unit)} unit={unit} />
      {segments.length > 1 && (
        <span
          ref={listRef}
          className={cn(
            'max-h-[4.5lh] scroll-fade-b overflow-y-auto overscroll-contain',
            // 밀어서 볼 것이 없으면 손가락과 휠을 뒤의 도면에 넘기는 방식
            isListCut && 'pointer-events-auto',
          )}
        >
          {shown.join(' + ')}
        </span>
      )}
    </>
  )
}
