import type { ReactElement, ReactNode } from 'react'
import { XIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { MEDIA } from '@/constants/media'
import { useMediaQuery } from '@/hooks/useMediaQuery'

type Props = {
  title: string
  // 글쇠로도 여는 서랍처럼 누른 자리가 정해지지 않으면 뺌. PC에서 누른 자리에 펼칠 때는 있어야 함
  trigger?: ReactElement
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  // PC에서의 모습. 누른 자리의 메뉴, 제목이 보이는 누른 자리의 창, 옆 서랍
  wideAs?: 'menu' | 'window' | 'drawer'
  children: ReactNode
}

export function Sheet({ title, trigger, isOpen, onOpenChange, wideAs = 'menu', children }: Props) {
  const isWide = useMediaQuery(MEDIA.wide)

  // 제목 줄에 놓이지만 내용 뒤에 그리는 것은 열었을 때의 첫 포커스를 검색 칸 같은 내용에 두기 위한 것
  const closeButton = (
    <Button
      variant="ghost"
      size="icon"
      aria-label="닫기"
      className={cn('absolute right-2 text-muted-foreground', isWide ? 'top-1.5 dense:top-2' : 'top-3.5')}
      onClick={() => onOpenChange(false)}
    >
      <XIcon />
    </Button>
  )

  if (isWide && wideAs !== 'drawer') {
    const isWindow = wideAs === 'window'
    return (
      <Popover open={isOpen} onOpenChange={onOpenChange}>
        <PopoverTrigger render={trigger} />
        <PopoverContent className={cn(isWindow && 'relative w-88 overflow-hidden py-0')}>
          <PopoverTitle
            className={
              isWindow ? 'flex h-bar shrink-0 items-center border-b pr-14 pl-gutter text-lg dense:pr-11' : 'sr-only'
            }
          >
            {title}
          </PopoverTitle>
          {isWindow ? <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div> : children}
          {isWindow && closeButton}
        </PopoverContent>
      </Popover>
    )
  }

  return (
    // PC의 서랍은 도면을 보면서 쓰는 자리. 바깥을 어둡게 가리지 않고, 도면을 눌러도 닫히지 않음
    <Drawer
      open={isOpen}
      onOpenChange={onOpenChange}
      modal={!isWide}
      disablePointerDismissal={isWide}
      swipeDirection={isWide ? 'right' : 'down'}
      showSwipeHandle={!isWide}
    >
      {trigger && <DrawerTrigger render={trigger} />}
      {/* 휴대폰은 열자마자 화면 키보드가 올라오지 않도록 시트 자체에 초점을 두는 기본값 그대로 */}
      <DrawerContent initialFocus={isWide ? true : undefined} className="pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <DrawerHeader className="pr-14 dense:pr-11">
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        {/* 줄과 줄 사이에서 잘리면 아래에 더 있는지 알 수 없어, 남은 내용이 있는 동안 끝을 흐리게. 예전 사파리는 끝까지 내려도 흐리기 때문에 제외 */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto supports-[animation-timeline:scroll()]:scroll-fade-b">
          {children}
        </div>
        {closeButton}
      </DrawerContent>
    </Drawer>
  )
}
