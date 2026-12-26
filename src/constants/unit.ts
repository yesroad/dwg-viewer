import type { LengthUnit } from '@/types/measure'

const LENGTH_UNITS: readonly LengthUnit[] = ['mm', 'cm', 'm', 'inch']

// 단위를 고르는 전환의 칸
export const LENGTH_UNIT_SEGMENTS = LENGTH_UNITS.map((unit) => ({ id: unit, label: unit }))

// 종이 위의 크기를 보여 주는 단위. 도면의 단위와 관계없이 mm
export const PAPER_UNIT: LengthUnit = 'mm'

export const MM_PER_INCH = 25.4

export const METERS_PER_UNIT: Record<LengthUnit, number> = { mm: 0.001, cm: 0.01, m: 1, inch: 0.0254 }

// 어느 단위로 보든 1mm보다 잘게 보이는 자릿수
export const UNIT_DECIMALS: Record<LengthUnit, number> = { mm: 1, cm: 2, m: 4, inch: 2 }

export const SQUARE_METERS_PER_PYEONG = 400 / 121

// 도면에 적힌 단위($INSUNITS)의 이름. 놓인 순서가 곧 그 값
export const DRAWING_UNIT_LABELS: readonly string[] = [
  '없음',
  'inch',
  'feet',
  'mile',
  'mm',
  'cm',
  'm',
  'km',
  'microinch',
  'mil',
  'yard',
  'Å',
  'nm',
  'µm',
  'dm',
  'dam',
  'hm',
  'Gm',
  'AU',
  '광년',
  'pc',
  'US survey feet',
  'US survey inch',
  'US survey yard',
  'US survey mile',
]
