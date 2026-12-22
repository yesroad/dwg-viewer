import { CornersOutIcon } from '@phosphor-icons/react'
import { cn } from 'cn'

type Props = { className?: string; onClick: () => void }

// 도면 위에 떠 있는 전체 보기 버튼
export function FitButton({ className, onClick }: Props) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-control cursor-pointer items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium shadow-md',
        className,
      )}
      onClick={onClick}
    >
      <CornersOutIcon className="text-[16px]" />
      전체 보기
    </button>
  )
}
