import type { ReactNode, Ref } from 'react'
import { Tabs } from '@/components/common/Tabs'
import type { PanelId, PanelTab } from '@/pages/viewer/panels'

type Props = {
  ref: Ref<HTMLDivElement>
  tabs: PanelTab[]
  panelId: PanelId
  onChange: (id: PanelId) => void
  children: ReactNode
}

const PANEL_ELEMENT_ID = 'viewer-panel'

export function PanelTabs({ ref, tabs, panelId, onChange, children }: Props) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Tabs
        label="도면 패널"
        tabs={tabs}
        value={panelId}
        panelId={PANEL_ELEMENT_ID}
        onChange={onChange}
        className="h-bar items-end px-2"
      />
      <div ref={ref} id={PANEL_ELEMENT_ID} role="tabpanel" className="flex min-h-0 flex-1 flex-col">
        {children}
      </div>
    </div>
  )
}
