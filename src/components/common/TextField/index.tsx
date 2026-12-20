import { useId, type ComponentProps } from 'react'

type Props = Omit<ComponentProps<'input'>, 'id' | 'className'> & {
  label: string
  error?: string
}

export function TextField({ label, error, ...props }: Props) {
  const id = useId()

  return (
    <div className="group/field">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-muted-foreground group-focus-within/field:text-primary"
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error && `${id}-error`}
        className="h-control w-full rounded-none border-b border-input bg-transparent outline-none placeholder:text-muted-foreground focus:border-primary focus:shadow-[0_1px_0_var(--primary)]"
        {...props}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
