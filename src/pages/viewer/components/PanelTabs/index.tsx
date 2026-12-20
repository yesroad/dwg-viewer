import type { ReactNode, Ref } from 'react'
import { Tabs } from '@/components/common/Tabs'
import { PANEL_TABS, type PanelId } from '@/pages/viewer/panels'

type Props = {
  ref: Ref<HTMLDivElement>
  panelId: PanelId
  onChange: (id: PanelId) => void
  children: ReactNode
}

const PANEL_ELEMENT_ID = 'viewer-panel'

export function PanelTabs({ ref, panelId, onChange, children }: Props) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Tabs
        label="도면 패널"
        tabs={PANEL_TABS}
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
