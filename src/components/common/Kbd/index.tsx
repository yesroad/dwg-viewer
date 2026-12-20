type Props = { children: string }

export function Kbd({ children }: Props) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-sm border bg-muted px-1 font-sans text-2xs font-medium text-muted-foreground">
      {children}
    </kbd>
  )
}
