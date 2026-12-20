import type { WheelEvent } from 'react'
import { Segments } from '@/components/common/Segments'
import type { LayoutState } from '@/types/engine'
import { useLayoutTabs } from './useLayoutTabs'

type Props = LayoutState & {
  isDisabled: boolean
  onSelect: (id: string) => void
}

// 가로 휠이 없는 마우스로도 화면 밖의 배치까지 볼 수 있게
function scrollByWheel({ currentTarget, deltaY }: WheelEvent<HTMLDivElement>) {
  currentTarget.scrollLeft += deltaY
}

export function LayoutTabs({ layouts, activeId, isDisabled, onSelect }: Props) {
  const { rowRef } = useLayoutTabs(activeId)

  return (
    <div ref={rowRef} className="min-w-0 scroll-px-10 [scrollbar-width:none] overflow-x-auto" onWheel={scrollByWheel}>
      <Segments
        label="모형/배치"
        segments={layouts.map(({ id, name, isModel }) => ({ id, label: isModel ? '모형' : name }))}
        value={activeId}
        isDisabled={isDisabled}
        onChange={onSelect}
      />
    </div>
  )
}
