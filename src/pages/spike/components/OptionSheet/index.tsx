import type { ReactElement } from 'react'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'

type Option = { id: string; label: string; isCurrent?: boolean }

type Props = {
  title: string
  trigger: ReactElement
  options: Option[]
  onSelect: (id: string) => void
}

export function OptionSheet({ title, trigger, options, onSelect }: Props) {
  return (
    <Drawer showSwipeHandle>
      <DrawerTrigger render={trigger}>{title}</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        <ul className="overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {options.map((option) => (
            <li key={option.id}>
              <DrawerClose
                render={<Button variant="ghost" className="h-12 w-full justify-between text-base" />}
                aria-current={option.isCurrent}
                onClick={() => onSelect(option.id)}
              >
                {option.label}
                {option.isCurrent && <span className="text-sm text-muted-foreground">현재</span>}
              </DrawerClose>
            </li>
          ))}
        </ul>
      </DrawerContent>
    </Drawer>
  )
}
