import { useState } from 'react'

export function useLockedPdf() {
  const [isAsking, setIsAsking] = useState(true)

  return { isAsking, openDialog: () => setIsAsking(true), closeDialog: () => setIsAsking(false) }
}
