import { useState } from 'react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { toast } from '@/components/ui/toast'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useRemoveFolder } from '@/queries/folder/mutations'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { countInside, formatCounts } from '@/utils/folderTree'

type Props = {
  folder: Folder
  folders: Folder[]
  drawings: Drawing[]
  isOpen: boolean
  onClose: () => void
  onRemoved: () => void
}

export function RemoveFolderDialog({ folder, folders, drawings, isOpen, onClose, onRemoved }: Props) {
  const removeFolder = useRemoveFolder()

  // 지운 뒤 창이 닫히는 동안 개수가 0으로 바뀌어 보이지 않게 열 때 센 값
  const [contents] = useState(() => formatCounts(countInside(folders, drawings, folder.id)))

  const handleConfirm = () =>
    removeFolder.mutate(folder.id, {
      onSuccess: () => {
        onRemoved()
        toast.add({ title: '폴더를 삭제했어요' })
      },
      onError: (error) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] }),
      onSettled: onClose,
    })

  return (
    <ConfirmDialog
      title="폴더를 삭제할까요?"
      confirmLabel="삭제"
      isOpen={isOpen}
      isPending={removeFolder.isPending}
      onOpenChange={onClose}
      onConfirm={handleConfirm}
    >
      <span className="block font-medium break-all text-foreground">{folder.name}</span>
      {contents
        ? `안에 든 ${contents}도 함께 지워요. 원본 파일은 그대로예요. 지운 뒤에는 되돌릴 수 없어요.`
        : '안에 든 도면이 없는 빈 폴더예요.'}
    </ConfirmDialog>
  )
}
