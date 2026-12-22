import { useState } from 'react'
import type { PdfPages } from '@/pdf/pages'
import type { PdfTextLine } from '@/types/pdf'

// 검색어와 지금 결과는 패널을 닫아도 남음
export function usePdfTextSearch(pages: PdfPages | null) {
  const [text, setText] = useState('')
  const [currentId, setCurrentId] = useState<string | null>(null)

  const changeText = (next: string) => {
    setText(next)
    setCurrentId(null)
    pages?.clearMark()
    void pages?.readText()
  }

  const moveTo = (line: PdfTextLine, visibleRight: number) => {
    setCurrentId(line.id)
    void pages?.moveToLine(line, visibleRight)
  }

  return { text, currentId, changeText, moveTo }
}

export type PdfTextSearch = ReturnType<typeof usePdfTextSearch>
