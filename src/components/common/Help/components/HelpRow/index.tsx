import type { Icon } from '@phosphor-icons/react'
import { IconBox } from '@/components/common/IconBox'

type Props = { Icon: Icon; name: string; text: string }

// 목록의 행과 같은 모양이지만, 설명을 줄이지 않고 다 보여 줌
export function HelpRow({ Icon: ItemIcon, name, text }: Props) {
  return (
    <li className="flex min-h-row items-center gap-3 px-gutter py-2 dense:gap-2 dense:py-1">
      <IconBox Icon={ItemIcon} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{name}</span>
        <span className="block text-xs text-muted-foreground">{text}</span>
      </span>
    </li>
  )
}
