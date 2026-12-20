import { InfoIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { HELP_TERMS } from '@/constants/help'
import type { HelpTermId } from '@/types/help'

type Props = { termId: HelpTermId }

// 낯선 말 옆에 두는 ⓘ. 누르면 그 말만 설명
export function TermTip({ termId }: Props) {
  const { name, text } = HELP_TERMS[termId]

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="link" size="icon" aria-label={`${name} 설명`} className="text-[18px] dense:text-[15px]" />
        }
      >
        <InfoIcon />
      </PopoverTrigger>
      <PopoverContent className="p-4">
        <PopoverTitle>{name}</PopoverTitle>
        <PopoverDescription className="mt-1 text-xs">{text}</PopoverDescription>
      </PopoverContent>
    </Popover>
  )
}
