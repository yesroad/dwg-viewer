export type MarkupKind = 'cloud' | 'arrow' | 'text' | 'rect' | 'circle' | 'highlight'

// 마크업을 그리는 동안의 상태
export type MarkupDraft = {
  kind: MarkupKind
  guide: string
  // PC에서 누른 자리에 문자를 입력하는 중인지
  isTyping: boolean
  // 안내와 취소, 확인이 든 엔진의 입력 패널이 떴는지
  hasPanel: boolean
}
