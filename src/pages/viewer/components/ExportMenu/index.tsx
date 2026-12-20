import { useState, type ReactElement } from 'react'
import { CaretRightIcon, FileIcon, ImageIcon, PrinterIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import { Segments } from '@/components/common/Segments'
import { Sheet } from '@/components/common/Sheet'
import type { ExportActions } from '@/pages/viewer/useExport'
import type { Drawing } from '@/types/drawing'
import type { CaptureRange } from '@/types/engine'
import { formatFileSize } from '@/utils/format'
import { ExportRow } from './components/ExportRow'

type Props = {
  trigger: ReactElement
  drawing: Drawing
  actions: ExportActions
}

const RANGES: { id: CaptureRange; label: string }[] = [
  { id: 'drawing', label: '전체' },
  { id: 'view', label: '현재 화면' },
]

export function ExportMenu({ trigger, drawing, actions }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [range, setRange] = useState<CaptureRange>('drawing')

  const { saveImage, shareImage, saveOriginal, shareOriginal, printDrawing } = actions

  const closeAnd = (action: () => unknown) => () => {
    setIsOpen(false)
    action()
  }

  return (
    <Sheet title="내보내기" trigger={trigger} isOpen={isOpen} onOpenChange={setIsOpen}>
      <div className="px-gutter pt-1 pb-2 dense:pt-2">
        <Segments label="범위" segments={RANGES} value={range} onChange={setRange} className="flex *:flex-1" />
      </div>
      <ExportRow
        Icon={ImageIcon}
        label="이미지"
        description="보는 배경 그대로"
        onSave={closeAnd(() => saveImage(range))}
        onShare={shareImage && closeAnd(() => shareImage(range))}
      />
      <ExportRow
        Icon={FileIcon}
        label="원본 파일"
        description={`${drawing.format.toUpperCase()}, ${formatFileSize(drawing.size)}`}
        onSave={closeAnd(saveOriginal)}
        onShare={shareOriginal && closeAnd(shareOriginal)}
      />
      <ListRow
        leading={
          <span className="grid size-10 shrink-0 place-items-center rounded-control bg-muted text-[20px] group-hover/row:bg-border dense:size-7 dense:text-[15px]">
            <PrinterIcon />
          </span>
        }
        label="인쇄"
        description="흰 바탕에 검정 선"
        trailing={<CaretRightIcon className="shrink-0 text-[18px] text-muted-foreground dense:text-[14px]" />}
        onClick={closeAnd(printDrawing)}
      />
    </Sheet>
  )
}
