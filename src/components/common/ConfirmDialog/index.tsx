import type { ReactNode } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

type Props = {
  title: string
  confirmLabel: string
  isOpen: boolean
  // 하는 중에는 그만둘 수 없어 두 버튼을 모두 끔
  isPending?: boolean
  isConfirmDisabled?: boolean
  // 설명 아래에 두는 고를 거리
  options?: ReactNode
  onOpenChange: (isOpen: boolean) => void
  onConfirm: () => void
  children: ReactNode
}

export function ConfirmDialog({
  title,
  confirmLabel,
  isOpen,
  isPending = false,
  isConfirmDisabled = false,
  onOpenChange,
  onConfirm,
  options,
  children,
}: Props) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        {options}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>취소</AlertDialogCancel>
          <AlertDialogAction disabled={isPending || isConfirmDisabled} onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
