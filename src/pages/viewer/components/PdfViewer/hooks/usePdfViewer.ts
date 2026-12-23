import type { MouseEvent } from 'react'
import { useHotkey } from '@/hooks/useHotkey'
import type { PanelTab } from '@/pages/viewer/panels'
import { useFullView } from '@/pages/viewer/hooks/useFullView'
import { usePanels } from '@/pages/viewer/hooks/usePanels'
import type { DrawingDetail } from '@/types/drawing'
import { useOpenPdf } from './useOpenPdf'
import { usePdfTextSearch } from './usePdfTextSearch'

const PDF_PANEL_TABS: PanelTab[] = [{ id: 'search', label: '검색' }]

export function usePdfViewer(drawing: DrawingDetail) {
  const { containerRef, state } = useOpenPdf(drawing)
  const pages = state.status === 'opened' ? state.pages : null
  const isOpened = pages !== null
  const { closeButtonRef, ...fullView } = useFullView(() => pages?.isWide() ?? false)
  const { panelRef, ...panels } = usePanels(isOpened && !fullView.isOpen, PDF_PANEL_TABS)
  const textSearch = usePdfTextSearch(pages)

  const turnBy = (step: number) => {
    if (pages) void pages.turnTo(pages.pageNumber.getSnapshot() + step)
  }

  const openFullView = (event: MouseEvent<HTMLElement>) => {
    panels.setIsSheetOpen(false)
    fullView.open(event)
  }

  useHotkey('KeyF', () => pages?.fit(), { isEnabled: isOpened })
  useHotkey('PageUp', () => turnBy(-1), { isEnabled: isOpened })
  useHotkey('PageDown', () => turnBy(1), { isEnabled: isOpened })

  return { containerRef, state, pages, textSearch, panelRef, panels, closeButtonRef, fullView, openFullView }
}
