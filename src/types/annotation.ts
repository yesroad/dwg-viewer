// 도면별 마크업과 측정 기록. 기록 하나하나의 모양은 엔진이 정하고, 앱은 그대로 저장했다가 돌려줌
export type Annotation = { markups: unknown[]; measurements: unknown[] }

export type AnnotationChange = Annotation & { hash: string }
