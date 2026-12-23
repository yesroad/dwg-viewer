import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { UNSUPPORTED_CONTENT_TEXT } from '@/constants/fileFormat'
import type { Drawing } from '@/types/drawing'
import { useRemoveDrawingAction } from '@/pages/library/hooks/useRemoveDrawingAction'

type Props = {
  drawing: Drawing
  isOpen: boolean
  onClose: () => void
  onRemoved: () => void
  onReopen: () => void
}

const REASON_TEXT = {
  damaged: '파일이 손상된 것 같아요. 원본을 다시 받아서 추가해 주세요.',
  unsupported: UNSUPPORTED_CONTENT_TEXT,
} as const

export function OpenFailureDialog({ drawing, isOpen, onClose, onRemoved, onReopen }: Props) {
  const { isRemoving, remove } = useRemoveDrawingAction({ onRemoved, onClose })
  const reopenRef = useRef<HTMLButtonElement>(null)

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent initialFocus={reopenRef}>
        <DialogHeader>
          <DialogTitle>파일을 열 수 없어요</DialogTitle>
          <DialogDescription>
            <span className="block font-medium break-all text-foreground">{drawing.name}</span>
            {REASON_TEXT[drawing.openFailure ?? 'damaged']}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" disabled={isRemoving} onClick={() => remove(drawing.hash)}>
            목록에서 삭제
          </Button>
          <Button ref={reopenRef} onClick={onReopen}>
            다시 추가
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
