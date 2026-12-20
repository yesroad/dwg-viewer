import { CornersOutIcon } from '@phosphor-icons/react'
import { openProgress } from '@/engine/status'
import { fitDrawing } from '@/engine/view'
import { useEngineState } from '@/hooks/useEngineState'
import type { Drawing } from '@/types/drawing'
import { useDrawingViewer } from '@/pages/viewer/useDrawingViewer'
import { DrawingToolbar } from '../DrawingToolbar'
import { DrawingTools } from '../DrawingTools'
import { LayerPanel } from '../LayerPanel'
import { LayoutTabs } from '../LayoutTabs'
import { MoreMenu } from '../MoreMenu'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { OpenProgress } from '../OpenProgress'
import { PanelSheet } from '../PanelSheet'
import { PanelTabs } from '../PanelTabs'
import { SearchPanel } from '../SearchPanel'
import { StatusBar } from '../StatusBar'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'

type Props = { drawing: Drawing; file: Blob }

function EngineProgress() {
  return <OpenProgress percentage={useEngineState(openProgress)} />
}

export function DrawingViewer({ drawing, file }: Props) {
  const { containerRef, state, isOpened, isMeasuring, panelRef, panels, ...viewer } = useDrawingViewer(drawing, file)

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
  const toolProps = {
    imageActions: viewer.imageActions,
    getPanelButtonProps: panels.getButtonProps,
    onMeasure: viewer.startMeasuring,
  }
  const panel = {
    layers: <LayerPanel />,
    search: (
      <SearchPanel
        textSearch={viewer.textSearch}
        isMeasuring={isMeasuring}
        onClose={() => panels.setIsSheetOpen(false)}
      />
    ),
  }[panels.panelId]

  const bars = {
    layoutTabs,
    menu: <MoreMenu {...backgroundProps} />,
    toolbar: <DrawingToolbar isMeasuring={isMeasuring} {...toolProps} />,
    tools: <DrawingTools {...toolProps} />,
    status: <StatusBar layoutTabs={layoutTabs} {...backgroundProps} />,
    panel: panels.isFixed && (
      <PanelTabs ref={panelRef} panelId={panels.panelId} onChange={panels.setPanelId}>
        {panel}
      </PanelTabs>
    ),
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
      {isOpened && !panels.isFixed && (
        <PanelSheet
          ref={panelRef}
          panelId={panels.panelId}
          isOpen={panels.isSheetOpen}
          onOpenChange={panels.setIsSheetOpen}
        >
          {panel}
        </PanelSheet>
      )}
      <output className="sr-only">{isOpened && '도면을 열었어요'}</output>
    </ViewerShell>
  )
}
