import { useId, useState, type ReactElement } from 'react'
import { FileIcon, FilePdfIcon, ImageIcon, PrinterIcon } from '@phosphor-icons/react'
import { IconBox } from '@/components/common/IconBox'
import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { Segments } from '@/components/common/Segments'
import { Sheet } from '@/components/common/Sheet'
import type { ExportActions } from '@/pages/viewer/useExport'
import type { Drawing } from '@/types/drawing'
import type { CaptureRange } from '@/types/engine'
import { formatFileSize } from '@/utils/format'
import { Checkbox } from '../Checkbox'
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
  const marksId = useId()
  const [isOpen, setIsOpen] = useState(false)
  const [range, setRange] = useState<CaptureRange>('drawing')

  const { saveImage, shareImage, savePdf, sharePdf, saveOriginal, shareOriginal, printDrawing, markChoice } = actions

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
        Icon={FilePdfIcon}
        label="PDF"
        description="확대해도 선명함"
        onSave={closeAnd(() => savePdf(range))}
        onShare={sharePdf && closeAnd(() => sharePdf(range))}
      />
      <ExportRow
        Icon={FileIcon}
        label="원본 파일"
        description={`${drawing.format.toUpperCase()}, ${formatFileSize(drawing.size)}`}
        onSave={closeAnd(saveOriginal)}
        onShare={shareOriginal && closeAnd(shareOriginal)}
      />
      <ListRow
        leading={<IconBox Icon={PrinterIcon} className="group-hover/row:bg-border" />}
        label="인쇄"
        description="흰 바탕에 검정 선"
        trailing={<RowCaret />}
        onClick={closeAnd(printDrawing)}
      />
      {markChoice && (
        <div className="mt-1 border-t pt-1">
          <ListRow
            render={(props) => <label htmlFor={marksId} {...props} />}
            label="마크업, 측정 표시 포함"
            trailing={
              <Checkbox
                id={marksId}
                aria-label="마크업, 측정 표시 포함"
                checked={markChoice.isIncluded}
                onChange={(event) => markChoice.setIsIncluded(event.target.checked)}
              />
            }
          />
        </div>
      )}
    </Sheet>
  )
}
