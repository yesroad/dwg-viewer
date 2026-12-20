import { Segments } from '@/components/common/Segments'
import type { LayoutState } from '@/types/engine'

type Props = LayoutState & {
  isDisabled: boolean
  onSelect: (id: string) => void
}

export function LayoutTabs({ layouts, activeId, isDisabled, onSelect }: Props) {
  return (
    <div className="min-w-0 [scrollbar-width:none] overflow-x-auto">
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
