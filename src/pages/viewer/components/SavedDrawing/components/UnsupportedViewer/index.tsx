import { UNSUPPORTED_CONTENT_TEXT } from '@/constants/fileFormat'
import { ViewerMessage } from '@/pages/viewer/components/ViewerMessage'
import { ViewerShell } from '@/pages/viewer/components/ViewerShell'
import type { DrawingDetail } from '@/types/drawing'

type Props = { drawing: DrawingDetail }

export function UnsupportedViewer({ drawing }: Props) {
  return (
    <ViewerShell name={drawing.name}>
      <ViewerMessage title="파일을 열 수 없어요" description={UNSUPPORTED_CONTENT_TEXT} />
    </ViewerShell>
  )
}
