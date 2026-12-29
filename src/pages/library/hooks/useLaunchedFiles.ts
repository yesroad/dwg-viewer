import { useEffect, useEffectEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from '@/components/ui/toast'
import { OPENED_PARAM } from '@/constants/routes'
import { takeLaunchedFiles } from '@/services/launchedFiles'

const NOT_RECEIVED_MESSAGE = {
  title: '파일을 받지 못했어요',
  description: '파일 열기로 열어 주세요.',
}

export function useLaunchedFiles(onReceive: (files: File[]) => void) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const isOpened = searchParams.has(OPENED_PARAM)

  const handleFiles = useEffectEvent((files: File[]) => {
    // 새로고침했을 때 또 기다리지 않게 지우는 표시. 크롬은 주소가 그대로인 화면에만 파일을 전달하므로 받은 뒤에 지움
    void navigate({ search: '' }, { replace: true })
    if (files.length > 0) onReceive(files)
    else toast.add({ type: 'error', ...NOT_RECEIVED_MESSAGE })
  })

  useEffect(() => {
    if (!isOpened) return

    void takeLaunchedFiles().then(handleFiles, () => handleFiles([]))
  }, [isOpened])
}
