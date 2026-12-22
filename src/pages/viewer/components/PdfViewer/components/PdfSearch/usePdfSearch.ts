import { useMemo } from 'react'
import { useEngineState } from '@/hooks/useEngineState'
import type { SearchRow } from '@/pages/viewer/components/SearchPanel/useSearchPanel'
import type { PdfPages } from '@/pdf/pages'
import type { PdfTextLine } from '@/types/pdf'
import { normalizeText } from '@/utils/searchText'

const READING_MESSAGE = { title: '찾는 중이에요' }
const NO_MATCH_MESSAGE = { title: '검색 결과가 없어요', description: '그림이나 선으로 된 글자는 찾지 못해요.' }
const NO_TEXT_MESSAGE = {
  title: '검색할 수 있는 글자가 없어요',
  description: '글자가 그림이나 선으로 된 PDF예요. 쪽을 넘기면서 찾아 주세요.',
}

function toRow({ id, text, pageNumber }: PdfTextLine): SearchRow {
  return { id, text, tag: `${pageNumber}쪽` }
}

export function usePdfSearch(pages: PdfPages, query: string) {
  const { lines, readCount } = useEngineState(pages.text)
  const keyword = normalizeText(query)
  const matches = useMemo(
    () => (keyword ? lines.filter(({ searchKey }) => searchKey.includes(keyword)) : []),
    [lines, keyword],
  )

  const isReading = readCount < pages.pageCount
  const doneMessage = lines.length === 0 ? NO_TEXT_MESSAGE : NO_MATCH_MESSAGE

  return {
    matches,
    toRow,
    emptyMessage: isReading ? READING_MESSAGE : doneMessage,
    progressText: isReading ? `${pages.pageCount}쪽 중 ${readCount}쪽까지 찾았어요` : undefined,
  }
}
