import { lazy, Suspense, useState, type ComponentType } from 'react'
import { Button } from '@/components/ui/button'
import { UNSUPPORTED_CONTENT_TEXT } from '@/constants/fileFormat'
import { LARGE_DRAWING_BYTES } from '@/constants/limits'
import { useGetDrawingDetail } from '@/queries/drawing/queries'
import type { DrawingDetail } from '@/types/drawing'
import { formatFileSize } from '@/utils/format'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { OpenProgress } from '../OpenProgress'
import { ViewerMessage } from '../ViewerMessage'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'

type Props = { hash: string }

type Viewer = ComponentType<{ drawing: DrawingDetail }>

const UnloadedViewer: Viewer = ({ drawing }) => (
  <ViewerShell name={drawing.name}>
    <OpenFailureMessage reason="connection" />
  </ViewerShell>
)

const UnsupportedViewer: Viewer = ({ drawing }) => (
  <ViewerShell name={drawing.name}>
    <ViewerMessage title="파일을 열 수 없어요" description={UNSUPPORTED_CONTENT_TEXT} />
  </ViewerShell>
)

// 엔진이 든 묶음은 도면을 열 때 받음. 받지 못한 것을 화면 전체의 오류로 넘기지 않고 연결 문제로 알리는 처리
function loadViewer(load: () => Promise<Viewer>) {
  return lazy(async () => {
    try {
      return { default: await load() }
    } catch (error) {
      console.error(error)
      return { default: UnloadedViewer }
    }
  })
}

const DrawingViewer = loadViewer(async () => (await import('../DrawingViewer')).DrawingViewer)

// 값을 여기서 바로 견주어야 끈 빌드에서 PDF 묶음이 통째로 빠짐
const PdfViewer =
  import.meta.env.PDF_VIEW === 'on'
    ? loadViewer(async () => (await import('../PdfViewer')).PdfViewer)
    : UnsupportedViewer

export function SavedDrawing({ hash }: Props) {
  const { data: drawing } = useGetDrawingDetail(hash)

  const [isLargeConfirmed, setIsLargeConfirmed] = useState(false)

  if (!drawing) {
    return (
      <ViewerShell name="도면">
        <ViewerMessage
          title="도면을 찾을 수 없어요"
          description="이 기기의 목록에 없는 도면이에요. 목록에서 다시 고르거나 파일을 추가해 주세요."
        />
      </ViewerShell>
    )
  }

  if (drawing.openFailure === 'unsupported') return <UnsupportedViewer drawing={drawing} />

  if (drawing.format === 'pdf') {
    return (
      <Suspense
        fallback={
          <ViewerShell name={drawing.name} bars={{}}>
            <WorkingPill text="PDF를 여는 중이에요" />
          </ViewerShell>
        }
      >
        <PdfViewer drawing={drawing} />
      </Suspense>
    )
  }

  // 요약은 이 기기에서 한 번이라도 다 열었을 때 남는 자료
  if (drawing.size >= LARGE_DRAWING_BYTES && !drawing.summary && !isLargeConfirmed) {
    return (
      <ViewerShell name={drawing.name}>
        <ViewerMessage
          title="큰 도면이에요"
          description={`파일이 ${formatFileSize(drawing.size)}라서 여는 데 오래 걸려요. 메모리가 부족하면 화면이 꺼질 수 있으니, 다른 탭과 앱을 닫고 열어 주세요.`}
        >
          <Button onClick={() => setIsLargeConfirmed(true)}>도면 열기</Button>
        </ViewerMessage>
      </ViewerShell>
    )
  }

  return (
    <Suspense
      fallback={
        <ViewerShell name={drawing.name} bars={{}}>
          <OpenProgress percentage={0} />
        </ViewerShell>
      }
    >
      <DrawingViewer drawing={drawing} />
    </Suspense>
  )
}
