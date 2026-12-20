import { Sheet } from '@/components/common/Sheet'
import { PANELS, type PanelId } from '@/pages/viewer/panels'

type Props = {
  openedId: PanelId | null
  onChange: (id: PanelId | null) => void
}

export function PanelSheets({ openedId, onChange }: Props) {
  return PANELS.map(({ id, label, Panel }) => (
    <Sheet
      key={id}
      title={label}
      wideAs="drawer"
      isOpen={openedId === id}
      onOpenChange={(isOpen) => onChange(isOpen ? id : null)}
    >
      <Panel />
    </Sheet>
  ))
}
