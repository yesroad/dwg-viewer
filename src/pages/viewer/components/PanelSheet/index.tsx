import type { ReactNode, Ref } from 'react'
import { Sheet } from '@/components/common/Sheet'
import { PANEL_TITLES, type PanelId } from '@/pages/viewer/panels'

type Props = {
  ref: Ref<HTMLDivElement>
  panelId: PanelId
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  children: ReactNode
}

export function PanelSheet({ ref, panelId, isOpen, onOpenChange, children }: Props) {
  return (
    <Sheet title={PANEL_TITLES[panelId]} wideAs="drawer" isOpen={isOpen} onOpenChange={onOpenChange}>
      <div ref={ref} className="flex min-h-0 flex-1 flex-col">
        {children}
      </div>
    </Sheet>
  )
}
