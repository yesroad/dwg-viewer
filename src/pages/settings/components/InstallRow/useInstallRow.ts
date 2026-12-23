import { useState } from 'react'
import { openInstallPrompt } from '@/services/appInstall'

// 브라우저가 설치 창을 줄 수 있으면 바로 띄우고, 없으면 추가하는 순서를 알림
export function useInstallRow() {
  const [isGuideOpen, setIsGuideOpen] = useState(false)

  const handleOpenChange = (next: boolean) => setIsGuideOpen(next && !openInstallPrompt())

  return { isGuideOpen, handleOpenChange }
}
