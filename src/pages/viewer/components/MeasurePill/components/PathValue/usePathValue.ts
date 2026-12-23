import { useCallback, useState } from 'react'

export function usePathValue() {
  const [isListCut, setIsListCut] = useState(false)

  // 목록은 구간이 둘이 되어야 나타나, 붙는 순간부터 크기를 지켜보는 방식
  const listRef = useCallback((list: HTMLElement) => {
    const observer = new ResizeObserver(() => setIsListCut(list.scrollHeight > list.clientHeight))
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  return { listRef, isListCut }
}
