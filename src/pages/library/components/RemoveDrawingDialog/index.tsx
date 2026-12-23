import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import type { Drawing } from '@/types/drawing'
import { useRemoveDrawingAction } from '@/pages/library/hooks/useRemoveDrawingAction'

type Props = {
  drawing: Drawing
  isOpen: boolean
  onClose: () => void
  onRemoved: () => void
}

export function RemoveDrawingDialog({ drawing, isOpen, onClose, onRemoved }: Props) {
  const { isRemoving, remove } = useRemoveDrawingAction({ onRemoved, onClose })

  return (
    <ConfirmDialog
      title="도면을 목록에서 삭제할까요?"
      confirmLabel="삭제"
      isOpen={isOpen}
      isPending={isRemoving}
      onOpenChange={onClose}
      onConfirm={() => remove(drawing.hash)}
    >
      <span className="block font-medium break-all text-foreground">{drawing.name}</span>이 기기에 저장된 사본을 지워요.
      원본 파일은 그대로예요.
    </ConfirmDialog>
  )
}
