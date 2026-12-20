import type { MouseEvent } from 'react'
import { switchBackground } from '@/engine/background'
import { switchLayout } from '@/engine/layout'
import { background, layoutState } from '@/engine/status'
import { fitDrawing } from '@/engine/view'
import { useEngineState } from '@/hooks/useEngineState'
import { useHotkey } from '@/hooks/useHotkey'
import type { Drawing } from '@/types/drawing'
import type { Background } from '@/types/engine'
import { useFullView } from './useFullView'
import { useImageActions } from './useImageActions'
import { useMeasure } from './useMeasure'
import { useOpenDrawing } from './useOpenDrawing'
import { usePanels } from './usePanels'
import { useTextSearch } from './useTextSearch'
import { useWork } from './useWork'

export function useDrawingViewer(drawing: Drawing, file: Blob) {
  const { containerRef, state } = useOpenDrawing(drawing, file)
  const { isMeasuring, startMeasuring } = useMeasure()
  const { progressText, runWork } = useWork()
  const imageActions = useImageActions(drawing.name, runWork)
  const textSearch = useTextSearch(runWork)
  const { layouts, activeId } = useEngineState(layoutState)
  const currentBackground = useEngineState(background)
  const isOpened = state.status === 'opened'
  const { closeButtonRef, ...fullView } = useFullView()
  const { panelRef, ...panels } = usePanels(isOpened && !fullView.isOpen)

  const selectLayout = (id: string) => {
    if (id === activeId) return
    void runWork({
      progressText: '배치를 바꾸는 중이에요',
      failureTitle: '배치를 바꾸지 못했어요',
      run: () => switchLayout(id),
    })
  }

  const selectBackground = (next: Background) =>
    void runWork({
      progressText: '배경을 바꾸는 중이에요',
      failureTitle: '배경을 바꾸지 못했어요',
      run: () => switchBackground(next),
    })

  const openFullView = (event: MouseEvent<HTMLElement>) => {
    panels.setIsSheetOpen(false)
    fullView.open(event)
  }

  useHotkey('KeyF', fitDrawing, { isEnabled: isOpened })

  return {
    containerRef,
    state,
    isOpened,
    isMeasuring,
    startMeasuring,
    progressText,
    imageActions,
    textSearch,
    panelRef,
    panels,
    closeButtonRef,
    fullView,
    openFullView,
    layouts,
    activeLayoutId: activeId,
    background: currentBackground,
    selectLayout,
    selectBackground,
  }
}
