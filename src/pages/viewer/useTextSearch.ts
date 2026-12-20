import { useState } from 'react'
import { layoutState } from '@/engine/status'
import { moveToText, type TextMatch } from '@/engine/textSearch'
import type { RunWork } from './useWork'

// 검색어와 지금 결과는 패널을 닫거나 탭을 바꿔도 남음
export function useTextSearch(runWork: RunWork) {
  const [query, setQuery] = useState({ text: '', layoutId: '' })
  const [currentId, setCurrentId] = useState<string | null>(null)

  const changeText = (text: string) => {
    // 결과의 순서는 글을 넣을 때의 배치가 기준. 결과를 따라 배치를 옮겨 다녀도 순서가 그대로
    setQuery({ text, layoutId: layoutState.getSnapshot().activeId })
    setCurrentId(null)
  }

  const moveTo = (match: TextMatch, visibleRight: number) =>
    runWork({
      progressText: '배치를 바꾸는 중이에요',
      failureTitle: '찾은 곳으로 이동하지 못했어요',
      run: () => {
        setCurrentId(match.textEntityId)
        return moveToText(match, visibleRight)
      },
    })

  return { query, currentId, changeText, moveTo }
}

export type TextSearch = ReturnType<typeof useTextSearch>
