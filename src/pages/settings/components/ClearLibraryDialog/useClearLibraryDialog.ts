import { toast } from '@/components/ui/toast'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useClearLibrary } from '@/queries/library/mutations'

type Options = { onClose: () => void; onCleared: () => void }

export function useClearLibraryDialog({ onClose, onCleared }: Options) {
  const { mutate, isPending } = useClearLibrary()

  const handleConfirm = () =>
    mutate(undefined, {
      onSuccess: () => {
        onCleared()
        toast.add({ title: '저장된 도면을 모두 삭제했어요' })
      },
      onError: (error) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] }),
      onSettled: onClose,
    })

  return { isPending, handleConfirm }
}
