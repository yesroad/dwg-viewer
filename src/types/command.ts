// 측정이나 마크업처럼 도면에서 점을 받는 동안의 안내
export type CommandPrompt = {
  // 하는 일. 예: 측정: 거리
  title: string
  guide: string
  // 손가락으로 쓰는 화면에서 엔진이 제 입력 패널을 띄웠는지. 띄우면 앱은 안내를 따로 보이지 않음
  hasPanel: boolean
  // 끝을 사용자가 정하는 단계(면적, PC에서 문자 입력)에만 있는 완료
  finish: { isEnabled: boolean; run: () => void } | null
  cancel: () => void
}
