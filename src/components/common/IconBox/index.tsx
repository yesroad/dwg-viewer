import type { Icon } from '@phosphor-icons/react'
import { cn } from 'cn'

type Props = { Icon: Icon; className?: string }

// 행의 이름 앞에 두는 회색 아이콘 칸
export function IconBox({ Icon: ItemIcon, className }: Props) {
  return (
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-control bg-muted text-[20px] dense:size-7 dense:text-[15px]',
        className,
      )}
    >
      <ItemIcon />
    </span>
  )
}
