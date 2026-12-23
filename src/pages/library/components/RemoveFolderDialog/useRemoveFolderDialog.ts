import { useState } from 'react'
import { toast } from '@/components/ui/toast'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useRemoveFolder } from '@/queries/folder/mutations'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { countInside, formatCounts } from '@/utils/folderTree'

type Options = {
  folder: Folder
  folders: Folder[]
  drawings: Drawing[]
  onClose: () => void
  onRemoved: () => void
}

export function useRemoveFolderDialog({ folder: { id }, folders, drawings, onClose, onRemoved }: Options) {
  const { mutate, isPending } = useRemoveFolder()

  // 지운 뒤 창이 닫히는 동안 개수가 0으로 바뀌어 보이지 않게 열 때 센 값
  const [contents] = useState(() => formatCounts(countInside(folders, drawings, id)))

  const handleConfirm = () =>
    mutate(id, {
      onSuccess: () => {
        onRemoved()
        toast.add({ title: '폴더를 삭제했어요' })
      },
      onError: (error) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] }),
      onSettled: onClose,
    })

  return { contents, isPending, handleConfirm }
}
