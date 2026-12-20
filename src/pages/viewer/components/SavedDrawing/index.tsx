import { lazy, Suspense, useState } from 'react'
import { Button } from '@/components/ui/button'
import { LARGE_DRAWING_BYTES } from '@/constants/limits'
import { useGetDrawingDetail } from '@/queries/drawing/queries'
import type { Drawing } from '@/types/drawing'
import { formatFileSize } from '@/utils/format'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { OpenProgress } from '../OpenProgress'
import { ViewerMessage } from '../ViewerMessage'
import { ViewerShell } from '../ViewerShell'

type Props = { hash: string }

type ViewerProps = { drawing: Drawing; file: Blob }

function UnloadedViewer({ drawing }: ViewerProps) {
  return (
    <ViewerShell name={drawing.name}>
      <OpenFailureMessage reason="connection" />
    </ViewerShell>
  )
}

// 엔진이 든 묶음은 도면을 열 때 받음. 받지 못한 것을 화면 전체의 오류로 넘기지 않고 연결 문제로 알리는 처리
const DrawingViewer = lazy(async () => {
  try {
    return { default: (await import('../DrawingViewer')).DrawingViewer }
  } catch (error) {
    console.error(error)
    return { default: UnloadedViewer }
  }
})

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

  if (!drawing.file || drawing.openFailure === 'unsupported') {
    return (
      <ViewerShell name={drawing.name}>
        <ViewerMessage
          title="파일을 열 수 없어요"
          description="DWG나 DXF 형식의 내용이 아니에요. 원본 파일을 확인하고 다시 추가해 주세요."
        />
      </ViewerShell>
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
      <DrawingViewer drawing={drawing} file={drawing.file} />
    </Suspense>
  )
}
