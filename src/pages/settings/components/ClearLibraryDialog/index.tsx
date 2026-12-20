import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { toast } from '@/components/ui/toast'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useClearLibrary } from '@/queries/library/mutations'

type Props = {
  contents: string
  isOpen: boolean
  onClose: () => void
  onCleared: () => void
}

export function ClearLibraryDialog({ contents, isOpen, onClose, onCleared }: Props) {
  const clearLibrary = useClearLibrary()

  const handleConfirm = () =>
    clearLibrary.mutate(undefined, {
      onSuccess: () => {
        onCleared()
        toast.add({ title: '저장된 도면을 모두 삭제했어요' })
      },
      onError: (error) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] }),
      onSettled: onClose,
    })

  return (
    <ConfirmDialog
      title="저장된 도면을 모두 삭제할까요?"
      confirmLabel="전체 삭제"
      isOpen={isOpen}
      isPending={clearLibrary.isPending}
      onOpenChange={onClose}
      onConfirm={handleConfirm}
    >
      {contents}를 이 기기에서 지워요. 원본 파일은 그대로예요. 지운 뒤에는 되돌릴 수 없어요.
    </ConfirmDialog>
  )
}
