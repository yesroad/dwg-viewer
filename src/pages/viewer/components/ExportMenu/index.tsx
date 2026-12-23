import { useId, type ReactElement } from 'react'
import { FileIcon, FilePdfIcon, ImageIcon, PrinterIcon } from '@phosphor-icons/react'
import { Checkbox } from '@/components/common/Checkbox'
import { IconBox } from '@/components/common/IconBox'
import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { Segments } from '@/components/common/Segments'
import { Sheet } from '@/components/common/Sheet'
import { TermTip } from '@/components/common/TermTip'
import type { ExportActions } from '@/pages/viewer/hooks/useExport'
import type { Drawing } from '@/types/drawing'
import { formatFileSize } from '@/utils/format'
import { SheetList } from '../SheetList'
import { ExportRow } from './components/ExportRow'
import { useExportMenu, type ExportRange } from './useExportMenu'

type Props = {
  trigger: ReactElement
  drawing: Drawing
  actions: ExportActions
}

const RANGES: { id: ExportRange; label: string }[] = [
  { id: 'drawing', label: '전체' },
  { id: 'view', label: '현재 화면' },
  { id: 'sheets', label: '도곽별' },
]

export function ExportMenu({ trigger, drawing, actions }: Props) {
  const marksId = useId()
  const {
    isOpen,
    changeOpen,
    currentRange,
    changeRange,
    isSheets,
    sheets,
    selected,
    setSelected,
    isEmpty,
    closeAnd,
    image,
    pdf,
  } = useExportMenu(actions)

  const { saveOriginal, shareOriginal, printDrawing, markChoice } = actions
  const ranges = actions.sheets ? RANGES : RANGES.filter(({ id }) => id !== 'sheets')

  return (
    <Sheet title="내보내기" trigger={trigger} isOpen={isOpen} onOpenChange={changeOpen}>
      <div className="flex items-center gap-1 px-gutter pt-1 pb-2 dense:pt-2">
        <Segments
          label="범위"
          segments={ranges}
          value={currentRange}
          onChange={changeRange}
          className="flex min-w-0 flex-1 *:flex-1"
        />
        {actions.sheets && <TermTip termId="sheet" />}
      </div>
      {isSheets && <SheetList sheets={sheets} selected={selected} onChange={setSelected} />}
      <ExportRow
        Icon={ImageIcon}
        label="이미지"
        description={isSheets ? '장마다 한 파일' : '보는 배경 그대로'}
        isDisabled={isEmpty}
        exceededShareLimit={image.exceededShareLimit}
        onSave={image.save}
        onShare={image.share}
      />
      <ExportRow
        Icon={FilePdfIcon}
        label="PDF"
        description={isSheets ? '한 파일에 장마다 한 쪽' : '확대해도 선명함'}
        isDisabled={isEmpty}
        onSave={pdf.save}
        onShare={pdf.share}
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
