import type { ComponentProps } from 'react'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { cn } from 'cn'

type Props = Omit<ComponentProps<'input'>, 'type' | 'onChange'> & {
  label: string
  onChange: (value: string) => void
}

export function SearchField({ label, onChange, className, ...props }: Props) {
  return (
    <label
      className={cn(
        'flex h-control shrink-0 items-center gap-2 rounded-control bg-muted px-3 text-muted-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring',
        className,
      )}
    >
      <MagnifyingGlassIcon className="shrink-0 text-[18px] dense:text-[16px]" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:grayscale"
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
    </label>
  )
}
