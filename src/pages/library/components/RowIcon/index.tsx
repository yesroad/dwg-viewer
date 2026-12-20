import type { ReactNode } from 'react'
import { cn } from 'cn'

type Props = { children: ReactNode; className?: string }

export function RowIcon({ children, className }: Props) {
  return (
    <span
      className={cn(
        'grid h-12 w-18 shrink-0 place-items-center overflow-hidden rounded-control bg-muted text-[22px] text-muted-foreground dense:h-8 dense:w-11 dense:text-[16px]',
        className,
      )}
    >
      {children}
    </span>
  )
}
