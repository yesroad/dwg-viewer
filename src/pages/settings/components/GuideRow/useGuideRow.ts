import { useState } from 'react'

export function useGuideRow(runDirectly?: () => boolean) {
  const [isOpen, setIsOpen] = useState(false)

  const handleOpenChange = (next: boolean) => setIsOpen(next && !runDirectly?.())

  return { isOpen, handleOpenChange }
}
