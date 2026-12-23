import { OpenFailureMessage } from '@/pages/viewer/components/OpenFailureMessage'
import { ViewerShell } from '@/pages/viewer/components/ViewerShell'
import type { DrawingDetail } from '@/types/drawing'

type Props = { drawing: DrawingDetail }

export function UnloadedViewer({ drawing }: Props) {
  return (
    <ViewerShell name={drawing.name}>
      <OpenFailureMessage reason="connection" />
    </ViewerShell>
  )
}
