import { useMemo } from 'react'
import { layoutState } from '@/engine/status'
import { findTexts, type TextMatch } from '@/engine/textSearch'
import { useEngineState } from '@/hooks/useEngineState'
import type { TextSearch } from '@/pages/viewer/hooks/useTextSearch'
import type { SearchRow } from '../SearchPanel/useSearchPanel'

const KIND_LABELS: Record<TextMatch['kind'], string> = {
  text: '문자',
  mtext: '문자',
  attribute: '블록',
  block: '블록',
  dimension: '치수',
  leader: '지시선',
  table: '표',
}

export function useDrawingSearch({ query }: TextSearch, isCommandRunning: boolean) {
  const { layouts, activeId } = useEngineState(layoutState)
  // 꺼진 레이어의 문자는 빠지는데, 레이어 패널과 함께 보이는 일이 없어 열릴 때 다시 찾는 것으로 충분
  const matches = useMemo(() => findTexts(query.text, query.layoutId), [query])

  // 결과가 여러 배치에 걸치면 모든 행에 배치 이름을 적음
  const hasOtherLayout = matches.some(({ layoutId }) => layoutId !== query.layoutId)

  const toRow = ({ textEntityId, text, kind, layoutId }: TextMatch): SearchRow => ({
    id: textEntityId,
    text,
    tag: KIND_LABELS[kind],
    description: hasOtherLayout ? layouts.find(({ id }) => id === layoutId)?.name : undefined,
    // 측정, 마크업 중에는 배치를 바꿀 수 없음
    isDisabled: isCommandRunning && layoutId !== activeId,
  })

  return { matches, toRow }
}
