import type { ReactNode } from 'react'
import { cn } from 'cn'

type Props = {
  title: string
  description?: string
  children?: ReactNode
  className?: string
}

export function StateMessage({ title, description, children, className }: Props) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-1 px-gutter text-center', className)}>
      <p className="text-lg leading-snug font-bold dense:font-semibold">{title}</p>
      {description && <p className="text-sm opacity-70">{description}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}
