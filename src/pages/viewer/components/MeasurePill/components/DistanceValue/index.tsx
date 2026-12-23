import type { LengthUnit, Measurement } from '@/types/measure'
import { formatLength } from '@/utils/format'
import { getDistance } from '@/utils/measure'
import { MainValue } from '../MainValue'

type Props = Pick<Measurement, 'points'> & { unit: LengthUnit }

export function DistanceValue({ points, unit }: Props) {
  const { length, deltaX, deltaY } = getDistance(points)

  return (
    <>
      <MainValue value={formatLength(length, unit)} unit={unit} />
      <span className="max-lg:hidden">ΔX {formatLength(deltaX, unit)}</span>
      <span className="max-lg:hidden">ΔY {formatLength(deltaY, unit)}</span>
    </>
  )
}
