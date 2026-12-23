import { useEngineState } from '@/hooks/useEngineState'
import type { PdfPages } from '@/pdf/pages'

type Props = { pages: PdfPages }

export function ZoomPercent({ pages }: Props) {
  return (
    <span title="전체 보기를 100%로 본 배율" className="ml-auto pl-3 text-sm text-muted-foreground tabular-nums">
      {useEngineState(pages.zoomPercent)}%
    </span>
  )
}
