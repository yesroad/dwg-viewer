export type PanelId = 'layers' | 'search'

export const PANEL_TABS: { id: PanelId; label: string }[] = [
  { id: 'layers', label: '레이어' },
  { id: 'search', label: '검색' },
]

// 서랍과 시트의 제목
export const PANEL_TITLES: Record<PanelId, string> = { layers: '레이어', search: '문자 검색' }
