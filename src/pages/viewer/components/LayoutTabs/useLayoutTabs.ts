import { useEffect, useRef } from 'react'

export function useLayoutTabs(activeId: string) {
  const rowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    rowRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [activeId])

  return { rowRef }
}
