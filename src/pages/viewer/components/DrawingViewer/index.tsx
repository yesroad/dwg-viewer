import { dragView, endDrag, startDrag } from '@/engine/input'
import { fitDrawing } from '@/engine/view'
import type { DrawingDetail } from '@/types/drawing'
import { CommandGuide } from '../CommandGuide'
import { DragPad } from '../DragPad'
import { DrawingSearch } from '../DrawingSearch'
import { DrawingStage } from '../DrawingStage'
import { DrawingToolbar } from '../DrawingToolbar'
import { DrawingTools } from '../DrawingTools'
import { FitButton } from '../FitButton'
import { FullViewButton } from '../FullViewButton'
import { FullViewTools } from '../FullViewTools'
import { InfoPanel } from '../InfoPanel'
import { LayerPanel } from '../LayerPanel'
import { LayoutTabs } from '../LayoutTabs'
import { MeasurePill } from '../MeasurePill'
import { MoreMenu } from '../MoreMenu'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { PanelSheet } from '../PanelSheet'
import { PanelTabs } from '../PanelTabs'
import { StatusBar } from '../StatusBar'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'
import { EngineProgress } from './components/EngineProgress'
import { useDrawingViewer } from './useDrawingViewer'

type Props = { drawing: DrawingDetail; startedAt: number }

export function DrawingViewer({ drawing, startedAt }: Props) {
  const {
    containerRef,
    state,
    isOpened,
    measure,
    markup,
    prompt,
    isCommandRunning,
    progressText,
    exportActions,
    textSearch,
    panelRef,
    panels,
    closeButtonRef,
    fullView,
    openFullView,
    layouts,
    activeLayoutId,
    selectLayout,
    background,
    selectBackground,
  } = useDrawingViewer(drawing)
  const { isMeasuring, shown, unit, clear } = measure
  const { tabs, isFixed, panelId, setPanelId, isSheetOpen, setIsSheetOpen, getButtonProps } = panels
  const { isOpen: isFullView, isTurned } = fullView

  if (state.status === 'failed') {
    return (
      <ViewerShell name={drawing.name}>
        <OpenFailureMessage reason={state.reason} />
      </ViewerShell>
    )
  }

  const layoutTabs = (
    <LayoutTabs layouts={layouts} activeId={activeLayoutId} isDisabled={isCommandRunning} onSelect={selectLayout} />
  )
  const backgroundProps = {
    background,
    isDisabled: isCommandRunning,
    onBackgroundChange: selectBackground,
  }
  const toolProps = {
    measure,
    markup,
    drawing,
    exportActions,
    getPanelButtonProps: getButtonProps,
  }
  const guide = prompt && !prompt.hasPanel && <CommandGuide prompt={prompt} />
  const measured = shown && <MeasurePill measurement={shown} unit={unit} isLive={isMeasuring} onClear={clear} />
  const panel = {
    layers: <LayerPanel />,
    info: <InfoPanel drawing={drawing} />,
    search: (
      <DrawingSearch
        textSearch={textSearch}
        isCommandRunning={isCommandRunning}
        onClose={() => setIsSheetOpen(false)}
      />
    ),
  }[panelId]

  const bars = {
    layoutTabs,
    fullViewButton: <FullViewButton isDisabled={isCommandRunning} onClick={openFullView} />,
    menu: <MoreMenu {...backgroundProps} getPanelButtonProps={getButtonProps} />,
    toolbar: (
      <DrawingToolbar
        isCommandRunning={isCommandRunning}
        isMeasureKeyOn={!isCommandRunning && !isFullView}
        onFullView={openFullView}
        {...toolProps}
      />
    ),
    tools: guide || <DrawingTools {...toolProps} />,
    status: <StatusBar leading={prompt ? guide : layoutTabs} {...backgroundProps} />,
    panel: isFixed && (
      <PanelTabs ref={panelRef} tabs={tabs} panelId={panelId} onChange={setPanelId}>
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
      isFullView={isFullView}
      canvasClassName={background === 'dark' ? 'bg-black' : 'bg-white'}
    >
      <DrawingStage
        ref={containerRef}
        isTurned={isTurned}
        // 엔진은 화면이 돌아간 것을 몰라, 돌려 보는 동안 직접 손가락을 받으면 도면이 손가락과 직각으로 움직이는 문제
        pad={isTurned && <DragPad onDrag={dragView} onDragStart={startDrag} onDragEnd={endDrag} />}
      >
        {isFullView ? (
          <FullViewTools closeButtonRef={closeButtonRef} onFit={fitDrawing} {...fullView}>
            {measured}
          </FullViewTools>
        ) : (
          <div className="pointer-events-none absolute inset-x-2 top-2 flex lg:inset-x-3 lg:top-3">{measured}</div>
        )}
        {isOpened && !isCommandRunning && !isFullView && (
          <FitButton className="absolute right-2 bottom-2 lg:hidden" onClick={fitDrawing} />
        )}
      </DrawingStage>
      {!isOpened && <EngineProgress startedAt={startedAt} />}
      <WorkingPill text={progressText} />
      {isOpened && !isFixed && (
        <PanelSheet ref={panelRef} panelId={panelId} isOpen={isSheetOpen} onOpenChange={setIsSheetOpen}>
          {panel}
        </PanelSheet>
      )}
      <output className="sr-only">{isOpened && '도면을 열었어요'}</output>
    </ViewerShell>
  )
}
