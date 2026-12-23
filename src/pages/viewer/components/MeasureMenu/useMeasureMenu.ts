import { useState } from 'react'
import { useHotkey } from '@/hooks/useHotkey'
import type { Measure } from '@/pages/viewer/hooks/useMeasure'
import type { MeasureKind } from '@/types/measure'

export function useMeasureMenu({ start }: Measure, isHotkeyOn: boolean) {
  const [isOpen, setIsOpen] = useState(false)

  const selectKind = (kind: MeasureKind) => {
    setIsOpen(false)
    start(kind)
  }

  useHotkey('KeyM', () => setIsOpen(true), { isEnabled: isHotkeyOn })

  return { isOpen, setIsOpen, selectKind }
}
