import { useState } from 'react'
import { toast } from '@/components/ui/toast'

type Work = {
  progressText: string
  failureTitle: string
  run: () => Promise<void>
}

export type RunWork = (work: Work) => Promise<void>

export function showFailure(title: string, error: unknown) {
  console.error(error)
  toast.add({
    type: 'error',
    title,
    description: '기기의 메모리가 부족할 수 있어요. 다른 탭과 앱을 닫고 다시 시도해 주세요.',
  })
}

// 배치 전환이나 이미지 만들기처럼 도면을 다시 그리는 일. 겹치면 서로의 화면을 망쳐 한 번에 하나만
export function useWork() {
  const [progressText, setProgressText] = useState<string | null>(null)

  const runWork: RunWork = async (work) => {
    if (progressText !== null) return
    setProgressText(work.progressText)
    try {
      await work.run()
    } catch (error) {
      showFailure(work.failureTitle, error)
    } finally {
      setProgressText(null)
    }
  }

  return { progressText, runWork }
}
