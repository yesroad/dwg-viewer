import { cn } from 'cn'

type Props = { children: string; className?: string }

export function SectionTitle({ children, className }: Props) {
  return (
    <h2 className={cn('px-gutter pt-5 pb-1 text-xs font-semibold text-muted-foreground dense:pt-4', className)}>
      {children}
    </h2>
  )
}
