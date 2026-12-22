export type PanelId = 'layers' | 'info' | 'search'

export type PanelTab = { id: PanelId; label: string }

export const PANEL_TABS: PanelTab[] = [
  { id: 'layers', label: '레이어' },
  { id: 'info', label: '정보' },
  { id: 'search', label: '검색' },
]

// 서랍과 시트의 제목
export const PANEL_TITLES: Record<PanelId, string> = { layers: '레이어', info: '도면 정보', search: '문자 검색' }
