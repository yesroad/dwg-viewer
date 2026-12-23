import { DotsThreeIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { BACKGROUND_LABEL } from '@/constants/background'
import type { Panels } from '@/pages/viewer/hooks/usePanels'
import type { Background } from '@/types/engine'

type Props = {
  background: Background
  isDisabled: boolean
  onBackgroundChange: (background: Background) => void
  getPanelButtonProps: Panels['getButtonProps']
}

export function MoreMenu({ background, isDisabled, onBackgroundChange, getPanelButtonProps }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="더 보기" disabled={isDisabled} />}>
        <DotsThreeIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem {...getPanelButtonProps('info')}>도면 정보</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>배경</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={background} onValueChange={onBackgroundChange}>
            {Object.entries(BACKGROUND_LABEL).map(([id, label]) => (
              <DropdownMenuRadioItem key={id} value={id} closeOnClick>
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
