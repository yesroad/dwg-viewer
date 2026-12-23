import type { MeasureKind } from '@/types/measure'

export const MEASURE_LABEL: Record<MeasureKind, string> = { distance: '거리', path: '연속 거리', area: '면적' }

// 값을 계산할 수 있는 점의 수
export const MEASURE_MIN_POINTS: Record<MeasureKind, number> = { distance: 2, path: 2, area: 3 }

export const CROSSING_GUIDE = '선이 엇갈려요. 다른 곳을 누르세요.'

// 찍은 점의 수에 맞는 안내. 그보다 더 찍었으면 마지막 것
export const MEASURE_GUIDES: Record<MeasureKind, readonly string[]> = {
  distance: ['첫 번째 점을 누르세요.', '두 번째 점을 누르세요.'],
  path: ['첫 번째 점을 누르세요.', '다음 점을 누르세요.', '다음 점을 누르거나 완료하세요.'],
  area: ['첫 번째 점을 누르세요.', '다음 점을 누르세요.', '다음 점을 누르세요.', '다음 점을 누르거나 완료하세요.'],
}
