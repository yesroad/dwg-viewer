import type { Point } from './engine'

// path는 이어 찍은 점을 따라가는 연속 거리
export type MeasureKind = 'distance' | 'path' | 'area'

export type LengthUnit = 'mm' | 'cm' | 'm' | 'inch'

// 누른 자리 그대로의 좌표. 배치에서는 종이 위의 자리
export type MeasuredShape = { kind: MeasureKind; points: Point[] }

// 뷰포트 안에서 쟀으면 거기 비친 모형의 좌표로, 밖에서 쟀으면 종이 위의 mm로 바꾼 값
export type Measurement = MeasuredShape & {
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
