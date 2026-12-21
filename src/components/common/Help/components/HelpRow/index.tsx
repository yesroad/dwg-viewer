import { cn } from 'cn'
import { IconBox } from '@/components/common/IconBox'
import type { HelpItem } from '@/constants/help'

type Props = { item: HelpItem }

// 목록의 행과 같은 모양이지만, 설명을 줄이지 않고 다 보여 줌
export function HelpRow({ item: { Icon, name, text, pcText = text, isTouchOnly } }: Props) {
  return (
    <li
      className={cn(
        'flex min-h-row items-center gap-3 px-gutter py-2 dense:gap-2 dense:py-1',
        isTouchOnly && 'dense:hidden',
      )}
    >
      <IconBox Icon={Icon} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{name}</span>
        <span className="block text-xs text-muted-foreground">
          <span className="dense:hidden">{text}</span>
          <span className="hidden dense:inline">{pcText}</span>
        </span>
      </span>
    </li>
  )
}
