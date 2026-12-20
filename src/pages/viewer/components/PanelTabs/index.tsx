import type { Ref } from 'react'
import { Tabs } from '@/components/common/Tabs'
import { PANELS, type PanelId } from '@/pages/viewer/panels'

type Props = {
  ref: Ref<HTMLDivElement>
  value: PanelId
  onChange: (id: PanelId) => void
}

const PANEL_ID = 'viewer-panel'

export function PanelTabs({ ref, value, onChange }: Props) {
  return (
    <div ref={ref} className="flex min-h-0 flex-1 flex-col">
      <Tabs
        label="도면 패널"
        tabs={PANELS}
        value={value}
        panelId={PANEL_ID}
        onChange={onChange}
        className="h-bar items-end px-2"
      />
      <div id={PANEL_ID} role="tabpanel" className="flex min-h-0 flex-1 flex-col">
        {PANELS.map(({ id, Panel }) => id === value && <Panel key={id} />)}
      </div>
    </div>
  )
}
