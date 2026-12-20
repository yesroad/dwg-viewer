import { ArrowsOutSimpleIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { openProgress } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'
import type { DrawingDetail } from '@/types/drawing'
import { useDrawingViewer } from '@/pages/viewer/useDrawingViewer'
import { DrawingStage } from '../DrawingStage'
import { DrawingToolbar } from '../DrawingToolbar'
import { DrawingTools } from '../DrawingTools'
import { FitButton } from '../FitButton'
import { FullViewTools } from '../FullViewTools'
import { InfoPanel } from '../InfoPanel'
import { LayerPanel } from '../LayerPanel'
import { LayoutTabs } from '../LayoutTabs'
import { MeasureGuide } from '../MeasureGuide'
import { MeasurePill } from '../MeasurePill'
import { MoreMenu } from '../MoreMenu'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { OpenProgress } from '../OpenProgress'
import { PanelSheet } from '../PanelSheet'
import { PanelTabs } from '../PanelTabs'
import { SearchPanel } from '../SearchPanel'
import { StatusBar } from '../StatusBar'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'

type Props = { drawing: DrawingDetail }

function EngineProgress() {
  return <OpenProgress percentage={useEngineState(openProgress)} />
}

export function DrawingViewer({ drawing }: Props) {
  const { containerRef, state, isOpened, measure, panelRef, panels, fullView, openFullView, ...viewer } =
    useDrawingViewer(drawing)
  const { draft, isMeasuring, shown } = measure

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
    measure,
    drawing,
    exportActions: viewer.exportActions,
    getPanelButtonProps: panels.getButtonProps,
  }
  const measureGuide = draft && !draft.hasPanel && <MeasureGuide {...measure} draft={draft} />
  const measured = shown && (
    <MeasurePill measurement={shown} unit={measure.unit} isLive={isMeasuring} onClear={measure.clear} />
  )
  const panel = {
    layers: <LayerPanel />,
    info: <InfoPanel drawing={drawing} />,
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
    fullViewButton: (
      <Button variant="ghost" size="icon" aria-label="도면만 보기" disabled={isMeasuring} onClick={openFullView}>
        <ArrowsOutSimpleIcon />
      </Button>
    ),
    menu: <MoreMenu {...backgroundProps} getPanelButtonProps={panels.getButtonProps} />,
    toolbar: (
      <DrawingToolbar isMeasureKeyOn={!isMeasuring && !fullView.isOpen} onFullView={openFullView} {...toolProps} />
    ),
    tools: measureGuide || <DrawingTools {...toolProps} />,
    status: <StatusBar leading={isMeasuring ? measureGuide : layoutTabs} {...backgroundProps} />,
    panel: panels.isFixed && (
      <PanelTabs ref={panelRef} panelId={panels.panelId} onChange={panels.setPanelId}>
        {panel}
      </PanelTabs>
    ),
    isMeasuring,
    isToolsHidden: isMeasuring && !measureGuide,
  }

  return (
    <ViewerShell
      name={drawing.name}
      bars={isOpened ? bars : {}}
      isFullView={fullView.isOpen}
      canvasClassName={viewer.background === 'dark' ? 'bg-black' : 'bg-white'}
    >
      <DrawingStage ref={containerRef} isTurned={fullView.isTurned}>
        {fullView.isOpen ? (
          <FullViewTools closeButtonRef={viewer.closeButtonRef} {...fullView}>
            {measured}
          </FullViewTools>
        ) : (
          <div className="pointer-events-none absolute inset-x-2 top-2 flex lg:inset-x-3 lg:top-3">{measured}</div>
        )}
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
