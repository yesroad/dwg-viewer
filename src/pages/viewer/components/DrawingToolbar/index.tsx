import type { MouseEvent } from 'react'
import {
  ArrowsOutSimpleIcon,
  CaretDownIcon,
  CornersOutIcon,
  ExportIcon,
  MagnifyingGlassIcon,
  PrinterIcon,
  RulerIcon,
  StackIcon,
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { fitDrawing } from '@/engine/view'
import type { ImageActions } from '@/pages/viewer/useImageActions'
import type { Panels } from '@/pages/viewer/usePanels'
import { ExportMenu } from '../ExportMenu'
import { ToolbarButton } from '../ToolbarButton'

type Props = {
  isMeasuring: boolean
  imageActions: ImageActions
  getPanelButtonProps: Panels['getButtonProps']
  onMeasure: () => void
  onFullView: (event: MouseEvent<HTMLElement>) => void
}

// PC의 위 도구 막대
export function DrawingToolbar({ isMeasuring, imageActions, getPanelButtonProps, onMeasure, onFullView }: Props) {
  return (
    <>
      <ToolbarButton Icon={CornersOutIcon} label="전체 보기" shortcut="F" isCompact onClick={fitDrawing} />
      <ToolbarButton
        Icon={ArrowsOutSimpleIcon}
        label="도면만 보기"
        isCompact
        disabled={isMeasuring}
        onClick={onFullView}
      />
      <ToolbarButton Icon={RulerIcon} label="측정" disabled={isMeasuring} onClick={onMeasure} />
      <ToolbarButton
        Icon={MagnifyingGlassIcon}
        label="문자 검색"
        shortcut="Ctrl+F"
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
      <span className="mx-2 h-5 w-px bg-border" />
      <ToolbarButton
        Icon={PrinterIcon}
        label="인쇄"
        isCompact
        disabled={isMeasuring}
        onClick={imageActions.printDrawing}
      />
      <ExportMenu
        actions={imageActions}
        trigger={
          <Button size="sm" className="ml-1 dense:h-9" disabled={isMeasuring}>
            <ExportIcon className="text-[18px]" />
            내보내기
            <CaretDownIcon className="text-[11px]" />
          </Button>
        }
      />
    </>
  )
}
