import { Button } from '@/components/ui/button'
import type { OpenErrorReason } from '@/types/engine'
import { ViewerMessage } from '../ViewerMessage'

type Props = { reason: OpenErrorReason }

const MESSAGE: Record<OpenErrorReason, { title: string; description: string }> = {
  damaged: {
    title: '파일을 열 수 없어요',
    description: '파일이 손상됐거나 그려진 것이 없는 도면이에요. 원본을 다시 받아서 추가해 주세요.',
  },
  connection: {
    title: '도면을 열지 못했어요',
    description: '도면을 여는 데 필요한 파일을 받지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.',
  },
  unknown: {
    title: '도면을 열지 못했어요',
    description: '기기의 메모리가 부족하거나 파일이 손상됐을 수 있어요. 다른 탭과 앱을 닫고 다시 열어 주세요.',
  },
}

export function OpenFailureMessage({ reason }: Props) {
  return (
    <div role="alert">
      <ViewerMessage {...MESSAGE[reason]}>
        {/* 새로고침으로 여는 것은 쌓인 메모리를 비우고, 받지 못한 파일을 처음부터 다시 받기 위한 것 */}
        {reason !== 'damaged' && <Button onClick={() => location.reload()}>다시 열기</Button>}
      </ViewerMessage>
    </div>
  )
}
