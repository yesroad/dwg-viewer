import { ArrowsOutSimpleIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { openProgress } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'
import type { Drawing } from '@/types/drawing'
import { useDrawingViewer } from '@/pages/viewer/useDrawingViewer'
import { DrawingStage } from '../DrawingStage'
import { DrawingToolbar } from '../DrawingToolbar'
import { DrawingTools } from '../DrawingTools'
import { FitButton } from '../FitButton'
import { FullViewTools } from '../FullViewTools'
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
  const { containerRef, state, isOpened, isMeasuring, panelRef, panels, fullView, openFullView, ...viewer } =
    useDrawingViewer(drawing, file)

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
    menu: (
      <>
        <Button variant="ghost" size="icon" aria-label="도면만 보기" disabled={isMeasuring} onClick={openFullView}>
          <ArrowsOutSimpleIcon />
        </Button>
        <MoreMenu {...backgroundProps} />
      </>
    ),
    toolbar: <DrawingToolbar isMeasuring={isMeasuring} onFullView={openFullView} {...toolProps} />,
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
      isFullView={fullView.isOpen}
      canvasClassName={viewer.background === 'dark' ? 'bg-black' : 'bg-white'}
    >
      <DrawingStage ref={containerRef} isTurned={fullView.isTurned}>
        {fullView.isOpen && <FullViewTools closeButtonRef={viewer.closeButtonRef} {...fullView} />}
        {isOpened && !isMeasuring && !fullView.isOpen && <FitButton className="absolute right-2 bottom-2 lg:hidden" />}
      </DrawingStage>
      {!isOpened && <EngineProgress />}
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
