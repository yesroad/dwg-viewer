import type { TextSearch } from '@/pages/viewer/hooks/useTextSearch'
import { SearchPanel } from '../SearchPanel'
import { useDrawingSearch } from './useDrawingSearch'

type Props = {
  textSearch: TextSearch
  isCommandRunning: boolean
  onClose: () => void
}

const EMPTY_MESSAGE = {
  title: '검색 결과가 없어요',
  description: '꺼진 레이어의 문자와 선으로 그린 글자는 찾지 않아요.',
}

export function DrawingSearch({ textSearch, isCommandRunning, onClose }: Props) {
  return (
    <SearchPanel
      {...useDrawingSearch(textSearch, isCommandRunning)}
      label="도면 안의 문자 검색"
      text={textSearch.query.text}
      currentId={textSearch.currentId}
      guideText="실명이나 도면 번호처럼 도면에 적힌 글자를 찾아요. 띄어쓰기는 구분하지 않아요."
      emptyMessage={EMPTY_MESSAGE}
      onTextChange={textSearch.changeText}
      onSelect={textSearch.moveTo}
      onClose={onClose}
    />
  )
}
