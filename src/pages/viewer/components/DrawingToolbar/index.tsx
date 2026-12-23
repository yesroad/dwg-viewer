import type { MouseEvent } from 'react'
import {
  ArrowsOutSimpleIcon,
  CaretDownIcon,
  CornersOutIcon,
  ExportIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  PencilSimpleLineIcon,
  PrinterIcon,
  RulerIcon,
  StackIcon,
} from '@phosphor-icons/react'
import { HelpButton } from '@/components/common/HelpButton'
import { Button } from '@/components/ui/button'
import { CTRL_KEY } from '@/constants/shortcut'
import { fitDrawing } from '@/engine/view'
import type { ExportActions } from '@/pages/viewer/hooks/useExport'
import type { Markup } from '@/pages/viewer/hooks/useMarkup'
import type { Measure } from '@/pages/viewer/hooks/useMeasure'
import type { Panels } from '@/pages/viewer/hooks/usePanels'
import type { Drawing } from '@/types/drawing'
import { ExportMenu } from '../ExportMenu'
import { MarkupMenu } from '../MarkupMenu'
import { MeasureMenu } from '../MeasureMenu'
import { ToolbarButton } from '../ToolbarButton'

type Props = {
  measure: Measure
  markup: Markup
  isCommandRunning: boolean
  isMeasureKeyOn: boolean
  drawing: Drawing
  exportActions: ExportActions
  getPanelButtonProps: Panels['getButtonProps']
  onFullView: (event: MouseEvent<HTMLElement>) => void
}

// PC의 위 도구 막대
export function DrawingToolbar({
  measure,
  markup,
  isCommandRunning,
  isMeasureKeyOn,
  drawing,
  exportActions,
  getPanelButtonProps,
  onFullView,
}: Props) {
  return (
    <>
      <ToolbarButton Icon={CornersOutIcon} label="전체 보기" shortcut="F" isCompact onClick={fitDrawing} />
      <ToolbarButton
        Icon={ArrowsOutSimpleIcon}
        label="도면만 보기"
        isCompact
        disabled={isCommandRunning}
        onClick={onFullView}
      />
      <MeasureMenu
        measure={measure}
        isHotkeyOn={isMeasureKeyOn}
        trigger={<ToolbarButton Icon={RulerIcon} label="측정" shortcut="M" hasMenu disabled={isCommandRunning} />}
      />
      <MarkupMenu
        markup={markup}
        trigger={<ToolbarButton Icon={PencilSimpleLineIcon} label="마크업" hasMenu disabled={isCommandRunning} />}
      />
      <ToolbarButton
        Icon={MagnifyingGlassIcon}
        label="문자 검색"
        shortcut={`${CTRL_KEY}+F`}
        {...getPanelButtonProps('search')}
      />
      <ToolbarButton
        Icon={StackIcon}
        label="레이어"
        shortcut="L"
        isCompact
        className="xl:hidden"
        {...getPanelButtonProps('layers')}
      />
      <ToolbarButton
        Icon={InfoIcon}
        label="도면 정보"
        isCompact
        className="xl:hidden"
        {...getPanelButtonProps('info')}
      />
      <HelpButton topicId="view" isDisabled={isCommandRunning} />
      <span className="mx-2 h-5 w-px bg-border" />
      <ToolbarButton
        Icon={PrinterIcon}
        label="인쇄"
        shortcut={`${CTRL_KEY}+P`}
        isCompact
        disabled={isCommandRunning}
        onClick={exportActions.printDrawing}
      />
      <ExportMenu
        drawing={drawing}
        actions={exportActions}
        trigger={
          <Button size="sm" className="ml-1 dense:h-9" disabled={isCommandRunning}>
            <ExportIcon className="text-[18px]" />
            내보내기
            <CaretDownIcon className="text-[11px]" />
          </Button>
        }
      />
    </>
  )
}
