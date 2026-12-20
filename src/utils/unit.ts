import { METERS_PER_UNIT, SQUARE_METERS_PER_PYEONG } from '@/constants/unit'
import type { LengthUnit } from '@/types/measure'

export function toSquareMeters(area: number, unit: LengthUnit): number {
  return area * METERS_PER_UNIT[unit] ** 2
}

export function toPyeong(squareMeters: number): number {
  return squareMeters / SQUARE_METERS_PER_PYEONG
}
