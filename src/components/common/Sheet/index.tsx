import type { ReactElement, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { MEDIA } from '@/constants/media'
import { useMediaQuery } from '@/hooks/useMediaQuery'

type Props = {
  title: string
  trigger: ReactElement
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  wideAs?: 'popover' | 'drawer'
  children: ReactNode
}

export function Sheet({ title, trigger, isOpen, onOpenChange, wideAs = 'popover', children }: Props) {
  const isWide = useMediaQuery(MEDIA.wide)

  if (isWide && wideAs === 'popover') {
    return (
      <Popover open={isOpen} onOpenChange={onOpenChange}>
        <PopoverTrigger render={trigger} />
        <PopoverContent>
          <PopoverTitle className="sr-only">{title}</PopoverTitle>
          {children}
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <Drawer
      open={isOpen}
      onOpenChange={onOpenChange}
      swipeDirection={isWide ? 'right' : 'down'}
      showSwipeHandle={!isWide}
    >
      <DrawerTrigger render={trigger} />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
        <DrawerFooter>
          <DrawerClose render={<Button variant="link" size="sm" />}>닫기</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
