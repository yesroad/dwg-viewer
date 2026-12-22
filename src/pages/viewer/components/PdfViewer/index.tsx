import { ArrowsOutSimpleIcon, CornersOutIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { HelpButton } from '@/components/common/HelpButton'
import { Button } from '@/components/ui/button'
import { CTRL_KEY } from '@/constants/shortcut'
import { useEngineState } from '@/hooks/useEngineState'
import type { PdfPages } from '@/pdf/pages'
import type { DrawingDetail } from '@/types/drawing'
import { DragPad } from '../DragPad'
import { DrawingStage } from '../DrawingStage'
import { FitButton } from '../FitButton'
import { FullViewTools } from '../FullViewTools'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { PanelSheet } from '../PanelSheet'
import { PanelTabs } from '../PanelTabs'
import { ToolbarButton } from '../ToolbarButton'
import { ToolButton } from '../ToolButton'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'
import { LockedPdf } from './components/LockedPdf'
import { PageTurner } from './components/PageTurner'
import { PdfSearch } from './components/PdfSearch'
import { usePdfViewer } from './usePdfViewer'

type Props = { drawing: DrawingDetail }

function ZoomPercent({ pages }: { pages: PdfPages }) {
  return (
    <span title="전체 보기를 100%로 본 배율" className="ml-auto pl-3 text-sm text-muted-foreground tabular-nums">
      {useEngineState(pages.zoomPercent)}%
    </span>
  )
}

function DrawingPill({ pages, className }: { pages: PdfPages; className?: string }) {
  return <WorkingPill text={useEngineState(pages.isDrawing) ? '쪽을 그리는 중이에요' : null} className={className} />
}

// PDF 열어 보기를 켠 빌드에서만 불러오는 묶음
export function PdfViewer({ drawing }: Props) {
  const { containerRef, state, pages, textSearch, panelRef, panels, closeButtonRef, fullView, openFullView } =
    usePdfViewer(drawing)

  if (state.status === 'failed') {
    return (
      <ViewerShell name={drawing.name} helpTopicId="pdf">
        <OpenFailureMessage reason={state.reason} />
      </ViewerShell>
    )
  }

  const panel = pages && (
    <PdfSearch pages={pages} textSearch={textSearch} onClose={() => panels.setIsSheetOpen(false)} />
  )
  const bars = pages && {
    layoutTabs: <PageTurner pages={pages} className="justify-between" />,
    fullViewButton: (
      <Button variant="ghost" size="icon" aria-label="도면만 보기" onClick={openFullView}>
        <ArrowsOutSimpleIcon />
      </Button>
    ),
    toolbar: (
      <>
        <ToolbarButton Icon={CornersOutIcon} label="전체 보기" shortcut="F" onClick={pages.fit} />
        <ToolbarButton Icon={ArrowsOutSimpleIcon} label="도면만 보기" onClick={openFullView} />
        <ToolbarButton
          Icon={MagnifyingGlassIcon}
          label="문자 검색"
          shortcut={`${CTRL_KEY}+F`}
          {...panels.getButtonProps('search')}
        />
        <HelpButton topicId="pdf" />
      </>
    ),
    tools: <ToolButton Icon={MagnifyingGlassIcon} label="검색" {...panels.getButtonProps('search')} />,
    status: (
      <>
        <PageTurner pages={pages} />
        <ZoomPercent pages={pages} />
      </>
    ),
    panel: panels.isFixed && (
      <PanelTabs ref={panelRef} tabs={panels.tabs} panelId={panels.panelId} onChange={panels.setPanelId}>
        {panel}
      </PanelTabs>
    ),
  }

  return (
    <ViewerShell name={drawing.name} bars={bars ?? {}} isFullView={fullView.isOpen} helpTopicId="pdf">
      <DrawingStage
        ref={containerRef}
        isTurned={fullView.isTurned}
        pad={pages && <DragPad className="cursor-grab active:cursor-grabbing" onDrag={pages.drag} />}
      >
        {pages && <DrawingPill pages={pages} className={cn(fullView.isOpen && 'top-16')} />}
        {pages && !fullView.isOpen && <FitButton className="absolute right-2 bottom-2 lg:hidden" onClick={pages.fit} />}
        {pages && fullView.isOpen && (
          <FullViewTools closeButtonRef={closeButtonRef} onFit={pages.fit} {...fullView}>
            <PageTurner pages={pages} className="pointer-events-auto rounded-full border bg-background shadow-md" />
          </FullViewTools>
        )}
      </DrawingStage>
      {state.status === 'loading' && <WorkingPill text="PDF를 여는 중이에요" />}
      {state.status === 'locked' && <LockedPdf isWrong={state.isWrong} onSubmit={state.submit} />}
      {pages && !panels.isFixed && (
        <PanelSheet
          ref={panelRef}
          panelId={panels.panelId}
          isOpen={panels.isSheetOpen}
          onOpenChange={panels.setIsSheetOpen}
        >
          {panel}
        </PanelSheet>
      )}
      <output className="sr-only">{pages && 'PDF를 열었어요'}</output>
    </ViewerShell>
  )
}
