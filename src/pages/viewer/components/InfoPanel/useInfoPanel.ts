import { useState } from 'react'
import { readDrawingInfo } from '@/engine/info'
import type { InfoRow } from './components/InfoRows'

export function useInfoPanel() {
  const [info] = useState(readDrawingInfo)

  const { unit, missingXrefs, undrawnObjects, replacedFonts } = info
  const rows: InfoRow[] = [
    { term: '없는 Xref', termId: 'xref', values: missingXrefs },
    {
      term: '표시 못 한 객체',
      values: undrawnObjects.map(({ label, count }) => `${label} ${count.toLocaleString('ko-KR')}`),
    },
    { term: '대체된 폰트', values: replacedFonts },
  ]

  return { unit, differences: rows.filter(({ values }) => values.length > 0) }
}
