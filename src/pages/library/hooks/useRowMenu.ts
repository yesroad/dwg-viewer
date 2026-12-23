import { useState } from 'react'

// 메뉴와 이동할 위치 목록이 한 자리에서 바뀜
export function useRowMenu() {
  const [isOpen, setIsOpen] = useState(false)
  const [isMoving, setIsMoving] = useState(false)

  const handleOpenChange = (nextIsOpen: boolean) => {
    setIsOpen(nextIsOpen)
    if (nextIsOpen) setIsMoving(false)
  }

  const closeAnd = (action: () => void) => {
    setIsOpen(false)
    action()
  }

  return { isOpen, isMoving, startMoving: () => setIsMoving(true), handleOpenChange, closeAnd }
}
