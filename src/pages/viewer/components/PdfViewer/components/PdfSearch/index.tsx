import type { PdfPages } from '@/pdf/pages'
import type { PdfTextSearch } from '@/pages/viewer/components/PdfViewer/hooks/usePdfTextSearch'
import { SearchPanel } from '@/pages/viewer/components/SearchPanel'
import { usePdfSearch } from './usePdfSearch'

type Props = {
  pages: PdfPages
  textSearch: PdfTextSearch
  onClose: () => void
}

export function PdfSearch({ pages, textSearch, onClose }: Props) {
  return (
    <SearchPanel
      {...usePdfSearch(pages, textSearch.text)}
      label="PDF 안의 문자 검색"
      text={textSearch.text}
      currentId={textSearch.currentId}
      guideText="실명이나 도면 번호처럼 PDF에 적힌 글자를 모든 쪽에서 찾아요. 띄어쓰기는 구분하지 않아요."
      onTextChange={textSearch.changeText}
      onSelect={textSearch.moveTo}
      onClose={onClose}
    />
  )
}
