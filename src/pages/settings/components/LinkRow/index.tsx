import { ArrowSquareOutIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'

type Props = {
  href: string
  label: string
  description?: string
}

// 새 탭으로 여는 행
export function LinkRow({ href, ...props }: Props) {
  return (
    <ListRow
      render={({ children, ...linkProps }) => (
        <a href={href} target="_blank" rel="noreferrer" {...linkProps}>
          {children}
        </a>
      )}
      trailing={<ArrowSquareOutIcon className="shrink-0 text-[18px] text-muted-foreground dense:text-[14px]" />}
      {...props}
    />
  )
}
