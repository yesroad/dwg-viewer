import type { LengthUnit, Measurement } from '@/types/measure'
import { formatArea } from '@/utils/format'
import { getArea, isCrossed } from '@/utils/measure'
import { toPyeong, toSquareMeters } from '@/utils/unit'
import { MainValue } from '../MainValue'

type Props = Pick<Measurement, 'points'> & { unit: LengthUnit }

export function AreaValue({ points, unit }: Props) {
  if (isCrossed(points)) return <span>선이 엇갈려 잴 수 없어요</span>
  const squareMeters = toSquareMeters(getArea(points), unit)

  return (
    <>
      <MainValue value={formatArea(squareMeters)} unit="㎡" />
      <span>{formatArea(toPyeong(squareMeters))}평</span>
    </>
  )
}
