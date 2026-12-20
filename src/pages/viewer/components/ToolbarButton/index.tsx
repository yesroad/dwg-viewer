import type { ComponentProps } from 'react'
import { CaretDownIcon, type Icon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'

type Props = Omit<ComponentProps<typeof Button>, 'children' | 'className'> & {
  className?: string
  Icon: Icon
  label: string
  shortcut?: string
  // 폭이 모자라면 이름을 숨기고 아이콘만 남김
  isCompact?: boolean
  // 누르면 그 자리에 고를 것이 펼쳐지는 버튼
  hasMenu?: boolean
}

// PC의 도구 막대에 놓는 버튼. 아이콘 옆에 이름
export function ToolbarButton({
  Icon: ToolIcon,
  label,
  shortcut,
  isCompact = false,
  hasMenu = false,
  className,
  ...props
}: Props) {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      className={cn('min-w-control px-2 dense:h-9 dense:min-w-9 dense:px-2', className)}
      {...props}
    >
      <ToolIcon className="text-[18px]" />
      <span className={cn(isCompact && 'hidden min-[1400px]:inline')}>{label}</span>
      {hasMenu && <CaretDownIcon className="text-[11px] text-muted-foreground" />}
    </Button>
  )
}
