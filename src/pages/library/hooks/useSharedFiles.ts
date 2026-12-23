import { useEffect, useEffectEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from '@/components/ui/toast'
import { OPENABLE_FORMATS_TEXT } from '@/constants/fileFormat'
import { SHARED_PARAM } from '@/constants/routes'
import { takeSharedFiles } from '@/services/sharedFiles'

const NOT_RECEIVED_MESSAGE = {
  title: '공유한 파일을 받지 못했어요',
  description: `${OPENABLE_FORMATS_TEXT} 파일을 기기에 저장한 뒤 파일 열기로 열어 주세요.`,
}

export function useSharedFiles(onReceive: (files: File[]) => void) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const isShared = searchParams.has(SHARED_PARAM)

  const handleFiles = useEffectEvent((files: File[]) => {
    if (files.length > 0) onReceive(files)
    else toast.add({ type: 'error', ...NOT_RECEIVED_MESSAGE })
  })

  useEffect(() => {
    if (!isShared) return

    // 새로고침하거나 뒤로 돌아왔을 때 또 받으려 하지 않게 지우는 표시
    void navigate({ search: '' }, { replace: true })
    void takeSharedFiles().then(handleFiles)
  }, [isShared, navigate])
}
