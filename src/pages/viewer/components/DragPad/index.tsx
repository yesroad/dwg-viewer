import { cn } from 'cn'
import { useDragPad, type DragActions } from './useDragPad'

type Props = DragActions & { className?: string }

// 도면 위를 덮고 손가락과 마우스를 받는 판
export function DragPad({ className, ...actions }: Props) {
  return <div className={cn('absolute inset-0 touch-none select-none', className)} {...useDragPad(actions)} />
}
