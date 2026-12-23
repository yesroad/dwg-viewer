import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { useRemoveFolderDialog } from './useRemoveFolderDialog'

type Props = {
  folder: Folder
  folders: Folder[]
  drawings: Drawing[]
  isOpen: boolean
  onClose: () => void
  onRemoved: () => void
}

export function RemoveFolderDialog({ folder, folders, drawings, isOpen, onClose, onRemoved }: Props) {
  const { contents, isPending, handleConfirm } = useRemoveFolderDialog({
    folder,
    folders,
    drawings,
    onClose,
    onRemoved,
  })

  return (
    <ConfirmDialog
      title="폴더를 삭제할까요?"
      confirmLabel="삭제"
      isOpen={isOpen}
      isPending={isPending}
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
