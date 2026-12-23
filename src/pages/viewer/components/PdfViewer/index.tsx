import { ArrowsOutSimpleIcon, CornersOutIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { HelpButton } from '@/components/common/HelpButton'
import { CTRL_KEY } from '@/constants/shortcut'
import type { DrawingDetail } from '@/types/drawing'
import { DragPad } from '../DragPad'
import { DrawingStage } from '../DrawingStage'
import { FitButton } from '../FitButton'
import { FullViewButton } from '../FullViewButton'
import { FullViewTools } from '../FullViewTools'
import { OpenFailureMessage } from '../OpenFailureMessage'
import { PanelSheet } from '../PanelSheet'
import { PanelTabs } from '../PanelTabs'
import { ToolbarButton } from '../ToolbarButton'
import { ToolButton } from '../ToolButton'
import { ViewerShell } from '../ViewerShell'
import { WorkingPill } from '../WorkingPill'
import { DrawingPill } from './components/DrawingPill'
import { LockedPdf } from './components/LockedPdf'
import { PageTurner } from './components/PageTurner'
import { PdfSearch } from './components/PdfSearch'
import { ZoomPercent } from './components/ZoomPercent'
import { usePdfViewer } from './hooks/usePdfViewer'

type Props = { drawing: DrawingDetail }

// PDF 열어 보기를 켠 빌드에서만 불러오는 묶음
export function PdfViewer({ drawing }: Props) {
  const { containerRef, state, pages, textSearch, panelRef, panels, closeButtonRef, fullView, openFullView } =
    usePdfViewer(drawing)
  const { tabs, isFixed, panelId, setPanelId, isSheetOpen, setIsSheetOpen, getButtonProps } = panels
  const { isOpen: isFullView, isTurned } = fullView

  if (state.status === 'failed') {
    return (
      <ViewerShell name={drawing.name} helpTopicId="pdf">
        <OpenFailureMessage reason={state.reason} />
      </ViewerShell>
    )
  }

  const panel = pages && <PdfSearch pages={pages} textSearch={textSearch} onClose={() => setIsSheetOpen(false)} />
  const bars = pages && {
    layoutTabs: <PageTurner pages={pages} className="justify-between" />,
    fullViewButton: <FullViewButton onClick={openFullView} />,
    toolbar: (
      <>
        <ToolbarButton Icon={CornersOutIcon} label="전체 보기" shortcut="F" onClick={pages.fit} />
        <ToolbarButton Icon={ArrowsOutSimpleIcon} label="도면만 보기" onClick={openFullView} />
        <ToolbarButton
          Icon={MagnifyingGlassIcon}
          label="문자 검색"
          shortcut={`${CTRL_KEY}+F`}
          {...getButtonProps('search')}
        />
        <HelpButton topicId="pdf" />
      </>
    ),
    tools: <ToolButton Icon={MagnifyingGlassIcon} label="검색" {...getButtonProps('search')} />,
    status: (
      <>
        <PageTurner pages={pages} />
        <ZoomPercent pages={pages} />
      </>
    ),
    panel: isFixed && (
      <PanelTabs ref={panelRef} tabs={tabs} panelId={panelId} onChange={setPanelId}>
        {panel}
      </PanelTabs>
    ),
  }

  return (
    <ViewerShell name={drawing.name} bars={bars ?? {}} isFullView={isFullView} helpTopicId="pdf">
      <DrawingStage
        ref={containerRef}
        isTurned={isTurned}
        pad={pages && <DragPad className="cursor-grab active:cursor-grabbing" onDrag={pages.drag} />}
      >
        {pages && <DrawingPill pages={pages} className={cn(isFullView && 'top-16')} />}
        {pages && !isFullView && <FitButton className="absolute right-2 bottom-2 lg:hidden" onClick={pages.fit} />}
        {pages && isFullView && (
          <FullViewTools closeButtonRef={closeButtonRef} onFit={pages.fit} {...fullView}>
            <PageTurner pages={pages} className="pointer-events-auto rounded-full border bg-background shadow-md" />
          </FullViewTools>
        )}
      </DrawingStage>
      {state.status === 'loading' && <WorkingPill text="PDF를 여는 중이에요" />}
      {state.status === 'locked' && <LockedPdf isWrong={state.isWrong} onSubmit={state.submit} />}
      {pages && !isFixed && (
        <PanelSheet ref={panelRef} panelId={panelId} isOpen={isSheetOpen} onOpenChange={setIsSheetOpen}>
          {panel}
        </PanelSheet>
      )}
      <output className="sr-only">{pages && 'PDF를 열었어요'}</output>
    </ViewerShell>
  )
}
