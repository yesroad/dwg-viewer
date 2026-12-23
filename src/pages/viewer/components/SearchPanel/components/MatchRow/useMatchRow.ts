import { useEffect, useRef } from 'react'

export function useMatchRow(isCurrent: boolean) {
  const rowRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (isCurrent) rowRef.current?.scrollIntoView({ block: 'nearest' })
  }, [isCurrent])

  return { rowRef }
}
