import type { Point } from './engine'

export type MeasureKind = 'distance' | 'area'

export type LengthUnit = 'mm' | 'cm' | 'm' | 'inch'

export type Measurement = {
  kind: MeasureKind
  points: Point[]
  // 배치에서 뷰포트 밖을 쟀을 때. 실제 크기가 아니라 종이 위의 크기
  isOnPaper: boolean
}

// 점을 받는 동안의 측정. 움직이는 커서의 자리까지 넣은 값
export type MeasureDraft = Measurement & {
  guide: string
  canFinish: boolean
  // 안내와 취소, 확인이 든 엔진의 입력 패널이 떴는지
  hasPanel: boolean
}
