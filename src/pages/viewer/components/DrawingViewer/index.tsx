import { ArrowsOutSimpleIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { dragView, endDrag, startDrag } from '@/engine/input'
import { openProgress } from '@/engine/status'
import { fitDrawing } from '@/engine/view'
import { useEngineState } from '@/hooks/useEngineState'
import type { DrawingDetail } from '@/types/drawing'
import { useDrawingViewer } from '@/pages/viewer/useDrawingViewer'
import { CommandGuide } from '../CommandGuide'
import { DragPad } from '../DragPad'
import { DrawingSearch } from '../DrawingSearch'
import { DrawingStage } from '../DrawingStage'
import { DrawingToolbar } from '../DrawingToolbar'
import { DrawingTools } from '../DrawingTools'
import { FitButton } from '../FitButton'
import { FullViewTools } from '../FullViewTools'
import { InfoPanel } from '../InfoPanel'
import { LayerPanel } from '../LayerPanel'
import { LayoutTabs } from '../LayoutTabs'
import { MeasurePill } from '../MeasurePill'
import { MoreMenu } from '../MoreMenu'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { OpenProgress } from '../OpenProgress'
import { PanelSheet } from '../PanelSheet'
import { PanelTabs } from '../PanelTabs'
import { StatusBar } from '../StatusBar'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'

type Props = { drawing: DrawingDetail }

function EngineProgress() {
  return <OpenProgress percentage={useEngineState(openProgress)} />
}

export function DrawingViewer({ drawing }: Props) {
  const { containerRef, state, isOpened, measure, prompt, isCommandRunning, panelRef, panels, fullView, ...viewer } =
    useDrawingViewer(drawing)
  const { isMeasuring, shown } = measure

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
      isDisabled={isCommandRunning}
      onSelect={viewer.selectLayout}
    />
  )
  const backgroundProps = {
    background: viewer.background,
    isDisabled: isCommandRunning,
    onBackgroundChange: viewer.selectBackground,
  }
  const toolProps = {
    measure,
    markup: viewer.markup,
    drawing,
    exportActions: viewer.exportActions,
    getPanelButtonProps: panels.getButtonProps,
  }
  const guide = prompt && !prompt.hasPanel && <CommandGuide prompt={prompt} />
  const measured = shown && (
    <MeasurePill measurement={shown} unit={measure.unit} isLive={isMeasuring} onClear={measure.clear} />
  )
  const panel = {
    layers: <LayerPanel />,
    info: <InfoPanel drawing={drawing} />,
    search: (
      <DrawingSearch
        textSearch={viewer.textSearch}
        isCommandRunning={isCommandRunning}
        onClose={() => panels.setIsSheetOpen(false)}
      />
    ),
  }[panels.panelId]

  const bars = {
    layoutTabs,
    fullViewButton: (
      <Button
        variant="ghost"
        size="icon"
        aria-label="도면만 보기"
        disabled={isCommandRunning}
        onClick={viewer.openFullView}
      >
        <ArrowsOutSimpleIcon />
      </Button>
    ),
    menu: <MoreMenu {...backgroundProps} getPanelButtonProps={panels.getButtonProps} />,
    toolbar: (
      <DrawingToolbar
        isCommandRunning={isCommandRunning}
        isMeasureKeyOn={!isCommandRunning && !fullView.isOpen}
        onFullView={viewer.openFullView}
        {...toolProps}
      />
    ),
    tools: guide || <DrawingTools {...toolProps} />,
    status: <StatusBar leading={prompt ? guide : layoutTabs} {...backgroundProps} />,
    panel: panels.isFixed && (
      <PanelTabs ref={panelRef} tabs={panels.tabs} panelId={panels.panelId} onChange={panels.setPanelId}>
        {panel}
      </PanelTabs>
    ),
    isCommandRunning,
    isToolsHidden: prompt?.hasPanel,
  }

  return (
    <ViewerShell
      name={drawing.name}
      bars={isOpened ? bars : {}}
      isFullView={fullView.isOpen}
      canvasClassName={viewer.background === 'dark' ? 'bg-black' : 'bg-white'}
    >
      <DrawingStage
        ref={containerRef}
        isTurned={fullView.isTurned}
        // 엔진은 화면이 돌아간 것을 몰라, 돌려 보는 동안 직접 손가락을 받으면 도면이 손가락과 직각으로 움직이는 문제
        pad={fullView.isTurned && <DragPad onDrag={dragView} onDragStart={startDrag} onDragEnd={endDrag} />}
      >
        {fullView.isOpen ? (
          <FullViewTools closeButtonRef={viewer.closeButtonRef} onFit={fitDrawing} {...fullView}>
            {measured}
          </FullViewTools>
        ) : (
          <div className="pointer-events-none absolute inset-x-2 top-2 flex lg:inset-x-3 lg:top-3">{measured}</div>
        )}
        {isOpened && !isCommandRunning && !fullView.isOpen && (
          <FitButton className="absolute right-2 bottom-2 lg:hidden" onClick={fitDrawing} />
        )}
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
