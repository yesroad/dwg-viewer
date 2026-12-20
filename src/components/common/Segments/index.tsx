import { cn } from 'cn'

type Segment<T extends string> = { id: T; label: string }

type Props<T extends string> = {
  label: string
  segments: readonly Segment<T>[]
  value: T
  isDisabled?: boolean
  className?: string
  onChange: (id: T) => void
}

export function Segments<T extends string>({ label, segments, value, isDisabled, className, onChange }: Props<T>) {
  return (
    <fieldset
      aria-label={label}
      disabled={isDisabled}
      className={cn('inline-flex gap-1 rounded-control bg-muted p-1 disabled:opacity-50', className)}
    >
      {segments.map((segment) => (
        <button
          key={segment.id}
          type="button"
          aria-pressed={segment.id === value}
          className="h-segment shrink-0 cursor-pointer rounded-lg px-4 text-sm font-medium whitespace-nowrap text-muted-foreground -outline-offset-2 hover:text-foreground aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-foreground aria-pressed:shadow-sm dense:rounded-md dense:px-3"
          onClick={() => onChange(segment.id)}
        >
          {segment.label}
        </button>
      ))}
    </fieldset>
  )
}
