import type { ComponentProps } from 'react'
import { DotsThreeVerticalIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

type Props = Omit<ComponentProps<typeof Button>, 'children' | 'className'> & { name: string }

export function RowMenuButton({ name, ...props }: Props) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`${name} 메뉴`}
      // 숨길 때도 자리를 남기는 것은, 메뉴에서 연 창을 닫으면 포커스가 이 버튼으로 돌아와야 하기 때문
      className="mr-2 text-muted-foreground dense:absolute dense:right-1 dense:mr-0 dense:border dense:bg-background dense:opacity-0 dense:group-hover:opacity-100 dense:group-has-focus-visible:opacity-100 dense:hover:bg-background dense:hover:text-foreground dense:data-popup-open:opacity-100"
      {...props}
    >
      <DotsThreeVerticalIcon />
    </Button>
  )
}
