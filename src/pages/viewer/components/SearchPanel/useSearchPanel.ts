import { useMemo, useRef, type SyntheticEvent } from 'react'
import { SEARCH_RESULT_LIMIT } from '@/constants/limits'
import { MEDIA } from '@/constants/media'
import { layoutState } from '@/engine/status'
import { findTexts, type TextMatch } from '@/engine/textSearch'
import { useEngineState } from '@/hooks/useEngineState'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { TextSearch } from '@/pages/viewer/useTextSearch'

type Options = {
  textSearch: TextSearch
  isCommandRunning: boolean
  onClose: () => void
}

export function useSearchPanel({ textSearch, isCommandRunning, onClose }: Options) {
  const { query, currentId, moveTo } = textSearch
  const isWide = useMediaQuery(MEDIA.wide)
  const { layouts, activeId } = useEngineState(layoutState)
  const panelRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // 꺼진 레이어의 문자는 빠지는데, 레이어 패널과 함께 보이는 일이 없어 열릴 때 다시 찾는 것으로 충분
  const matches = useMemo(() => findTexts(query.text, query.layoutId), [query])

  const shownMatches = matches.slice(0, SEARCH_RESULT_LIMIT)
  const currentIndex = shownMatches.findIndex(({ textEntityId }) => textEntityId === currentId)
  // 결과가 여러 배치에 걸치면 모든 행에 배치 이름을 적음
  const hasOtherLayout = matches.some(({ layoutId }) => layoutId !== query.layoutId)

  const getLayoutName = ({ layoutId }: TextMatch) =>
    hasOtherLayout ? layouts.find(({ id }) => id === layoutId)?.name : undefined

  // 측정, 마크업 중에는 배치를 바꿀 수 없음
  const isBlocked = ({ layoutId }: TextMatch) => isCommandRunning && layoutId !== activeId

  const selectMatch = (match: TextMatch) => {
    // 움직이는 중인 서랍의 자리는 믿을 수 없어, 도면이 보이는 오른쪽 끝은 폭으로 계산
    const coveredWidth = isWide && panelRef.current ? panelRef.current.offsetWidth : 0
    void moveTo(match, window.innerWidth - coveredWidth)
    if (!isWide) onClose()
  }

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault()
    if (!isWide) {
      // 시트가 도면을 가려 옮겨도 보이지 않음. 화면 키보드만 내려 결과를 보여 줌
      inputRef.current?.blur()
      return
    }
    const following = [...shownMatches.slice(currentIndex + 1), ...shownMatches.slice(0, currentIndex + 1)]
    const next = following.find((match) => !isBlocked(match))
    if (next) selectMatch(next)
  }

  return {
    panelRef,
    inputRef,
    totalCount: matches.length,
    shownMatches,
    currentIndex,
    getLayoutName,
    isBlocked,
    selectMatch,
    handleSubmit,
  }
}
