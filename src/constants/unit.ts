import type { LengthUnit } from '@/types/measure'

export const LENGTH_UNITS: readonly LengthUnit[] = ['mm', 'cm', 'm', 'inch']

export const DEFAULT_LENGTH_UNIT: LengthUnit = 'mm'

// 배치의 종이는 도면의 단위와 관계없이 mm
export const PAPER_UNIT: LengthUnit = 'mm'

export const METERS_PER_UNIT: Record<LengthUnit, number> = { mm: 0.001, cm: 0.01, m: 1, inch: 0.0254 }

// 어느 단위로 보든 1mm보다 잘게 보이는 자릿수
export const UNIT_DECIMALS: Record<LengthUnit, number> = { mm: 1, cm: 2, m: 4, inch: 2 }

export const SQUARE_METERS_PER_PYEONG = 400 / 121
