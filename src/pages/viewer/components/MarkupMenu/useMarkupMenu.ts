import { useState } from 'react'
import type { Markup } from '@/pages/viewer/hooks/useMarkup'
import type { MarkupKind } from '@/types/markup'

export function useMarkupMenu({ start, clear }: Markup) {
  const [isOpen, setIsOpen] = useState(false)
  const [isClearing, setIsClearing] = useState(false)

  const selectKind = (kind: MarkupKind) => {
    setIsOpen(false)
    start(kind)
  }

  const askClear = () => {
    setIsOpen(false)
    setIsClearing(true)
  }

  const handleClear = () => {
    setIsClearing(false)
    clear()
  }

  return { isOpen, setIsOpen, isClearing, setIsClearing, selectKind, askClear, handleClear }
}
