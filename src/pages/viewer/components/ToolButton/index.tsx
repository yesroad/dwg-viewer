import type { ComponentProps } from 'react'
import type { Icon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

type Props = Omit<ComponentProps<typeof Button>, 'children'> & { Icon: Icon; label: string }

// 휴대폰의 도구 막대에 놓는 버튼. 아이콘 아래에 이름
export function ToolButton({ Icon: ToolIcon, label, ...props }: Props) {
  return (
    <Button
      variant="ghost"
      className="m-1 h-auto min-h-12 min-w-0 flex-col gap-1 px-1 text-2xs -outline-offset-2"
      {...props}
    >
      <ToolIcon className="text-[24px]" />
      {label}
    </Button>
  )
}
