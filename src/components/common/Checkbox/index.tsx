import type { ComponentProps } from 'react'
import { CheckIcon } from '@phosphor-icons/react'

type Props = Omit<ComponentProps<'input'>, 'type' | 'className'>

export function Checkbox(props: Props) {
  return (
    <span className="relative grid size-6 shrink-0 place-items-center dense:size-4">
      <input
        type="checkbox"
        className="peer absolute inset-0 cursor-pointer appearance-none rounded-md border-2 border-input bg-background checked:border-primary checked:bg-primary dense:rounded-sm dense:border-[1.5px]"
        {...props}
      />
      <CheckIcon className="pointer-events-none relative hidden text-[16px] text-primary-foreground peer-checked:block dense:text-[11px]" />
    </span>
  )
}
