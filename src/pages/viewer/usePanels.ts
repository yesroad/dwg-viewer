import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { MEDIA } from '@/constants/media'
import { useHotkey } from '@/hooks/useHotkey'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { PanelId } from './panels'

// 넓은 PC는 오른쪽에 늘 보이는 패널의 탭, 좁은 PC와 휴대폰은 서랍과 시트
export function usePanels(isEnabled: boolean) {
  const isFixed = useMediaQuery(MEDIA.fixedPanel)
  const fixedRef = useRef<HTMLDivElement>(null)

  const [tab, setTab] = useState<PanelId>('layers')
  const [openedId, setOpenedId] = useState<PanelId | null>(null)

  const openPanel = (id: PanelId) => {
    if (!isFixed) {
      setOpenedId(id)
      return
    }
    // 탭을 바꾼 화면이 그려진 뒤라야 그 안의 입력 칸으로 옮길 수 있음
    flushSync(() => setTab(id))
    fixedRef.current?.querySelector('input')?.focus()
  }

  useHotkey('KeyL', () => openPanel('layers'), { isEnabled })

  return { isFixed, fixedRef, tab, setTab, openedId, setOpenedId, openPanel }
}

export type Panels = ReturnType<typeof usePanels>
