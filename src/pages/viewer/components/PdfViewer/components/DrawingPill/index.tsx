import { useEngineState } from '@/hooks/useEngineState'
import { WorkingPill } from '@/pages/viewer/components/WorkingPill'
import type { PdfPages } from '@/pdf/pages'

type Props = { pages: PdfPages; className?: string }

export function DrawingPill({ pages, className }: Props) {
  return <WorkingPill text={useEngineState(pages.isDrawing) ? '쪽을 그리는 중이에요' : null} className={className} />
}
