import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useClearLibraryDialog } from './useClearLibraryDialog'

type Props = {
  contents: string
  isOpen: boolean
  onClose: () => void
  onCleared: () => void
}

export function ClearLibraryDialog({ contents, isOpen, onClose, onCleared }: Props) {
  const { isPending, handleConfirm } = useClearLibraryDialog({ onClose, onCleared })

  return (
    <ConfirmDialog
      title="저장된 도면을 모두 삭제할까요?"
      confirmLabel="전체 삭제"
      isOpen={isOpen}
      isPending={isPending}
      onOpenChange={onClose}
      onConfirm={handleConfirm}
    >
      {contents}를 이 기기에서 지워요. 원본 파일은 그대로예요. 지운 뒤에는 되돌릴 수 없어요.
    </ConfirmDialog>
  )
}
