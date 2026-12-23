import { toast } from '@/components/ui/toast'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useRemoveDrawing } from '@/queries/drawing/mutations'

type Options = { onRemoved: () => void; onClose: () => void }

export function useRemoveDrawingAction({ onRemoved, onClose }: Options) {
  const { mutate, isPending } = useRemoveDrawing()

  const remove = (hash: string) =>
    mutate(hash, {
      onSuccess: () => {
        onRemoved()
        toast.add({ title: '도면을 목록에서 삭제했어요' })
      },
      onError: (error) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] }),
      onSettled: onClose,
    })

  return { isRemoving: isPending, remove }
}
