import { expect, test } from 'vitest'
import type { LengthUnit } from '@/types/measure'
import { toPyeong, toSquareMeters } from './unit'

test.each<[number, LengthUnit, number]>([
  [24_000_000, 'mm', 24],
  [240_000, 'cm', 24],
  [24, 'm', 24],
  [1550, 'inch', 0.999998],
])('%d %s² 은 %d ㎡', (area, unit, squareMeters) => {
  expect(toSquareMeters(area, unit)).toBeCloseTo(squareMeters, 5)
})

test('㎡를 평으로 바꿈', () => {
  expect(toPyeong(3.305785)).toBeCloseTo(1, 5)
  expect(toPyeong(84)).toBeCloseTo(25.41, 5)
})
