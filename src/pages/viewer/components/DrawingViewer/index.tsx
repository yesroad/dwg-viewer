import { CaretDownIcon, CornersOutIcon, ExportIcon, PrinterIcon, RulerIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { openProgress } from '@/engine/status'
import { fitDrawing } from '@/engine/view'
import { useEngineState } from '@/hooks/useEngineState'
import type { Drawing } from '@/types/drawing'
import { useDrawingViewer } from '@/pages/viewer/useDrawingViewer'
import { ExportMenu } from '../ExportMenu'
import { LayoutTabs } from '../LayoutTabs'
import { MoreMenu } from '../MoreMenu'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { OpenProgress } from '../OpenProgress'
import { StatusBar } from '../StatusBar'
import { ToolbarButton } from '../ToolbarButton'
import { ToolButton } from '../ToolButton'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'

type Props = { drawing: Drawing; file: Blob }

function EngineProgress() {
  return <OpenProgress percentage={useEngineState(openProgress)} />
}

export function DrawingViewer({ drawing, file }: Props) {
  const { containerRef, state, isOpened, isMeasuring, imageActions, ...viewer } = useDrawingViewer(drawing, file)

  if (state.status === 'failed') {
    return (
      <ViewerShell name={drawing.name}>
        <OpenFailureMessage reason={state.reason} />
      </ViewerShell>
    )
  }

  const layoutTabs = (
    <LayoutTabs
      layouts={viewer.layouts}
      activeId={viewer.activeLayoutId}
      isDisabled={isMeasuring}
      onSelect={viewer.selectLayout}
    />
  )
  const backgroundProps = {
    background: viewer.background,
    isDisabled: isMeasuring,
    onBackgroundChange: viewer.selectBackground,
  }
  const bars = {
    layoutTabs,
    menu: <MoreMenu {...backgroundProps} />,
    toolbar: (
      <>
        <ToolbarButton Icon={CornersOutIcon} label="전체 보기" shortcut="F" isCompact onClick={fitDrawing} />
        <ToolbarButton Icon={RulerIcon} label="측정" disabled={isMeasuring} onClick={viewer.startMeasuring} />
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
    ),
    tools: (
      <>
        <ToolButton Icon={RulerIcon} label="측정" onClick={viewer.startMeasuring} />
        <ExportMenu actions={imageActions} trigger={<ToolButton Icon={ExportIcon} label="내보내기" />} />
      </>
    ),
    status: <StatusBar layoutTabs={layoutTabs} {...backgroundProps} />,
    isToolsHidden: isMeasuring,
  }

  return (
    <ViewerShell
      name={drawing.name}
      bars={isOpened ? bars : {}}
      canvasClassName={viewer.background === 'dark' ? 'bg-black' : 'bg-white'}
    >
      <div ref={containerRef} className="absolute inset-0" />
      {!isOpened && <EngineProgress />}
      {isOpened && !isMeasuring && (
        <button
          type="button"
          className="absolute right-2 bottom-2 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium shadow-md lg:hidden"
          onClick={fitDrawing}
        >
          <CornersOutIcon className="text-[16px]" />
          전체 보기
        </button>
      )}
      <WorkingPill text={viewer.progressText} />
      <output className="sr-only">{isOpened && '도면을 열었어요'}</output>
    </ViewerShell>
  )
}
