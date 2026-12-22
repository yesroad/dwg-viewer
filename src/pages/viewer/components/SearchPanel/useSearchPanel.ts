import { useRef, type SyntheticEvent } from 'react'
import { SEARCH_RESULT_LIMIT } from '@/constants/limits'
import { MEDIA } from '@/constants/media'
import { useMediaQuery } from '@/hooks/useMediaQuery'

export type SearchRow = {
  id: string
  text: string
  // 오른쪽 끝에 적는 종류나 쪽
  tag: string
  description?: string
  isDisabled?: boolean
}

export type SearchResults<T> = {
  matches: T[]
  toRow: (match: T) => SearchRow
  currentId: string | null
  // visibleRight는 도면이 서랍에 가리지 않고 보이는 오른쪽 끝(창의 왼쪽부터 px)
  onSelect: (match: T, visibleRight: number) => unknown
  onClose: () => void
}

export function useSearchPanel<T>({ matches, toRow, currentId, onSelect, onClose }: SearchResults<T>) {
  const isWide = useMediaQuery(MEDIA.wide)
  const panelRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const shownMatches = matches.slice(0, SEARCH_RESULT_LIMIT)
  const rows = shownMatches.map(toRow)
  const currentIndex = rows.findIndex(({ id }) => id === currentId)

  const select = (index: number) => {
    // 움직이는 중인 서랍의 자리는 믿을 수 없어, 도면이 보이는 오른쪽 끝은 폭으로 계산
    const coveredWidth = isWide && panelRef.current ? panelRef.current.offsetWidth : 0
    onSelect(shownMatches[index], window.innerWidth - coveredWidth)
    if (!isWide) onClose()
  }

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault()
    if (!isWide) {
      // 시트가 도면을 가려 옮겨도 보이지 않음. 화면 키보드만 내려 결과를 보여 줌
      inputRef.current?.blur()
      return
    }
    const following = [...rows.slice(currentIndex + 1), ...rows.slice(0, currentIndex + 1)]
    const next = following.find(({ isDisabled }) => !isDisabled)
    if (next) select(rows.indexOf(next))
  }

  return { panelRef, inputRef, totalCount: matches.length, rows, currentIndex, select, handleSubmit }
}
