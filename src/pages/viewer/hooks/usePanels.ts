import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { MEDIA } from '@/constants/media'
import { useHotkey } from '@/hooks/useHotkey'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { PANEL_TABS, type PanelId } from '../panels'

// 넓은 PC는 오른쪽에 늘 보이는 자리, 좁은 PC는 서랍, 휴대폰은 시트. 보이는 패널은 어디서나 하나
export function usePanels(isEnabled: boolean, tabs = PANEL_TABS) {
  const isFixed = useMediaQuery(MEDIA.fixedPanel)
  const isWide = useMediaQuery(MEDIA.wide)
  const panelRef = useRef<HTMLDivElement>(null)

  const [panelId, setPanelId] = useState(tabs[0].id)
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  const openPanel = (id: PanelId) => {
    // 바뀐 패널이 그려진 뒤라야 그 안의 입력 칸으로 옮길 수 있음
    flushSync(() => {
      setPanelId(id)
      setIsSheetOpen(!isFixed)
    })
    // 휴대폰에서는 화면 키보드가 시트를 가리지 않도록 입력 칸을 누를 때까지 그대로 둠
    if (!isWide) return
    const input = panelRef.current?.querySelector('input')
    input?.focus()
    input?.select()
  }

  const getButtonProps = (id: PanelId) => ({
    'aria-haspopup': isFixed ? undefined : ('dialog' as const),
    'aria-expanded': isFixed ? undefined : isSheetOpen && panelId === id,
    onClick: () => openPanel(id),
  })

  useHotkey('KeyL', () => openPanel('layers'), { isEnabled: isEnabled && tabs.some(({ id }) => id === 'layers') })
  useHotkey('KeyF', () => openPanel('search'), { withCtrl: true, isEnabled })

  return { tabs, isFixed, panelRef, panelId, setPanelId, isSheetOpen, setIsSheetOpen, getButtonProps }
}

export type Panels = ReturnType<typeof usePanels>
