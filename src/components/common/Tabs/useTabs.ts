import { useRef, type KeyboardEvent } from 'react'

export type Tab<T extends string> = { id: T; label: string }

type Options<T extends string> = {
  tabs: readonly Tab<T>[]
  value: T
  onChange: (id: T) => void
}

export function useTabs<T extends string>({ tabs, value, onChange }: Options<T>) {
  const listRef = useRef<HTMLDivElement>(null)

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (step === undefined) return

    const current = tabs.findIndex((tab) => tab.id === value)
    const next = (current + step + tabs.length) % tabs.length
    event.preventDefault()
    onChange(tabs[next].id)
    listRef.current?.querySelectorAll('button')[next].focus()
  }

  return { listRef, handleKeyDown }
}
