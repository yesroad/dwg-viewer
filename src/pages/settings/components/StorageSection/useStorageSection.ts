import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ROUTES } from '@/constants/routes'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { formatCounts } from '@/utils/folderTree'

export function useStorageSection(drawings: Drawing[], folders: Folder[]) {
  const navigate = useNavigate()

  // 지운 뒤 창이 닫히는 동안 개수가 0으로 바뀌어 보이지 않게 열 때 센 값
  const [contents, setContents] = useState('')
  const [isClearOpen, setIsClearOpen] = useState(false)

  const counts = formatCounts({ folderCount: folders.length, drawingCount: drawings.length })

  const openClearDialog = () => {
    setContents(counts)
    setIsClearOpen(true)
  }

  // 들어온 길에 있던 폴더와 도면도 지워졌으므로 뒤로 버튼이 목록으로 가게 바꿈
  const handleCleared = () => void navigate(ROUTES.settings, { replace: true })

  return {
    isEmpty: counts === '',
    contents,
    isClearOpen,
    openClearDialog,
    closeClearDialog: () => setIsClearOpen(false),
    handleCleared,
  }
}
