import { useState, type ReactElement } from 'react'
import { ImageIcon, PrinterIcon, ShareNetworkIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import { Sheet } from '@/components/common/Sheet'
import type { ImageActions } from '@/pages/viewer/useImageActions'

type Props = {
  trigger: ReactElement
  actions: ImageActions
}

export function ExportMenu({ trigger, actions }: Props) {
  const [isOpen, setIsOpen] = useState(false)

  const rows = [
    { label: 'PNG 이미지', description: '긴 변 4,000 px', Icon: ImageIcon, onSelect: actions.saveImage },
    { label: '공유', description: 'PNG 이미지를 다른 앱으로', Icon: ShareNetworkIcon, onSelect: actions.shareImage },
    { label: '인쇄', description: '흰 바탕에 검정 선', Icon: PrinterIcon, onSelect: actions.printDrawing },
  ]

  return (
    <Sheet title="내보내기" trigger={trigger} isOpen={isOpen} onOpenChange={setIsOpen}>
      {rows.map(({ label, description, Icon, onSelect }) => (
        <ListRow
          key={label}
          leading={
            <span className="grid size-10 shrink-0 place-items-center rounded-control bg-muted text-[20px] group-hover/row:bg-border dense:size-7 dense:text-[15px]">
              <Icon />
            </span>
          }
          label={label}
          description={description}
          onClick={() => {
            setIsOpen(false)
            void onSelect()
          }}
        />
      ))}
    </Sheet>
  )
}
