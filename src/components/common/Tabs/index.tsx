import { cn } from 'cn'
import { useTabs, type Tab } from './useTabs'

type Props<T extends string> = {
  label: string
  tabs: readonly Tab<T>[]
  value: T
  panelId: string
  onChange: (id: T) => void
  className?: string
}

export function Tabs<T extends string>({ label, tabs, value, panelId, onChange, className }: Props<T>) {
  const { listRef, handleKeyDown } = useTabs({ tabs, value, onChange })

  return (
    <div ref={listRef} role="tablist" aria-label={label} className={cn('flex shrink-0 border-b px-gutter', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === value}
          aria-controls={panelId}
          tabIndex={tab.id === value ? 0 : -1}
          className="h-11 flex-1 cursor-pointer border-b-2 border-transparent text-sm font-medium whitespace-nowrap text-muted-foreground -outline-offset-2 hover:text-foreground aria-selected:border-primary aria-selected:font-semibold aria-selected:text-foreground lg:flex-none lg:px-3 dense:h-9"
          onClick={() => onChange(tab.id)}
          onKeyDown={handleKeyDown}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
