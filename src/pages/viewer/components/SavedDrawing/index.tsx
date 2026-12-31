import { lazy, Suspense, type ComponentType } from 'react'
import { Button } from '@/components/ui/button'
import { getDevice } from '@/services/device'
import type { DrawingDetail } from '@/types/drawing'
import { formatFileSize } from '@/utils/format'
import { OpenProgress } from '../OpenProgress'
import { ViewerMessage } from '../ViewerMessage'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'
import { UnloadedViewer } from './components/UnloadedViewer'
import { UnsupportedViewer } from './components/UnsupportedViewer'
import { useSavedDrawing } from './useSavedDrawing'

type Props = { hash: string }

type Viewer = ComponentType<{ drawing: DrawingDetail; startedAt: number }>

function estimatedOpenTime(size: number): string {
  const megabytes = size / (1024 * 1024)
  const device = getDevice()
  if (megabytes < 20) return { pc: '약 10초', ios: '약 15초', android: '약 20초' }[device]
  if (megabytes < 50) return { pc: '약 15초', ios: '약 20초', android: '약 40초' }[device]
  const seconds = { pc: 20, ios: 20, android: 60 }[device] * Math.max(1, megabytes / 100)
  return `약 ${Math.ceil(seconds / 10) * 10}초`
}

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
  const { drawing, shouldConfirm, confirmLarge, startedAt } = useSavedDrawing(hash)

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
        <PdfViewer drawing={drawing} startedAt={startedAt} />
      </Suspense>
    )
  }

  if (shouldConfirm) {
    return (
      <ViewerShell name={drawing.name}>
        <ViewerMessage
          title="큰 도면이에요"
          description={`파일이 ${formatFileSize(drawing.size)}라서 여는 데 ${estimatedOpenTime(drawing.size)} 걸릴 수 있어요. 도면 내용과 기기에 따라 달라요. 메모리가 부족하면 화면이 꺼질 수 있으니, 다른 탭과 앱을 닫고 열어 주세요.`}
        >
          <Button onClick={confirmLarge}>도면 열기</Button>
        </ViewerMessage>
      </ViewerShell>
    )
  }

  return (
    <Suspense
      fallback={
        <ViewerShell name={drawing.name} bars={{}}>
          <OpenProgress percentage={0} startedAt={startedAt} />
        </ViewerShell>
      }
    >
      <DrawingViewer drawing={drawing} startedAt={startedAt} />
    </Suspense>
  )
}
