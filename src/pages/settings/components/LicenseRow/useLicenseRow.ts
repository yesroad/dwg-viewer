import { useState } from 'react'

export function useLicenseRow() {
  const [isOpen, setIsOpen] = useState(false)

  return { isOpen, setIsOpen }
}
