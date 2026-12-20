import type { ReactNode } from 'react'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cn } from 'cn'

type Props = Omit<useRender.ComponentProps<'button'>, 'children'> & {
  leading?: ReactNode
  label: ReactNode
  description?: ReactNode
  trailing?: ReactNode
  // 행 자체는 누르지 않고 값을 보여 주거나 안의 버튼만 누르는 행
  isStatic?: boolean
}

export function ListRow({
  leading,
  label,
  description,
  trailing,
  isStatic = false,
  className,
  render = isStatic ? <div /> : undefined,
  ...props
}: Props) {
  return useRender({
    defaultTagName: 'button',
    render,
    props: mergeProps<'button'>(
      {
        type: render ? undefined : 'button',
        className: cn(
          'group/row flex min-h-row w-full cursor-pointer items-center gap-3 px-gutter py-2 text-left -outline-offset-2 transition-colors hover:bg-muted active:bg-muted dense:gap-2 dense:py-1',
          isStatic && 'cursor-default hover:bg-transparent active:bg-transparent',
          className,
        ),
        children: (
          <>
            {leading}
            <span className="min-w-0 flex-1">
              <span className={cn('block truncate', leading ? 'font-semibold' : 'font-medium')}>{label}</span>
              {description && <span className="block truncate text-xs text-muted-foreground">{description}</span>}
            </span>
            {trailing}
          </>
        ),
      },
      props,
    ),
  })
}
