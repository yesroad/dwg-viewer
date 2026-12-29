import type { MouseEvent } from 'react'
import { getActiveSpace, switchBackground } from '@/engine/background'
import { switchLayout } from '@/engine/layout'
import { background, layoutState } from '@/engine/status'
import { fitDrawing, isWideDrawing } from '@/engine/view'
import { useEngineState } from '@/hooks/useEngineState'
import { useHotkey } from '@/hooks/useHotkey'
import { useUpdateSetting } from '@/queries/setting/mutations'
import { useGetSettings } from '@/queries/setting/queries'
import type { DrawingDetail } from '@/types/drawing'
import type { Background } from '@/types/engine'
import { useExport } from '@/pages/viewer/hooks/useExport'
import { useFullView } from '@/pages/viewer/hooks/useFullView'
import { useMarkup } from '@/pages/viewer/hooks/useMarkup'
import { useMeasure } from '@/pages/viewer/hooks/useMeasure'
import { useOpenDrawing } from '@/pages/viewer/hooks/useOpenDrawing'
import { usePanels } from '@/pages/viewer/hooks/usePanels'
import { useTextSearch } from '@/pages/viewer/hooks/useTextSearch'
import { useWork } from '@/pages/viewer/hooks/useWork'

export function useDrawingViewer(drawing: DrawingDetail) {
  const { data: settings } = useGetSettings()
  const { mutate: updateSetting } = useUpdateSetting()
  const { progressText, runWork } = useWork()
  const { containerRef, state } = useOpenDrawing(drawing, {
    backgrounds: settings.backgrounds,
    isWorking: progressText !== null,
  })
  const measure = useMeasure(settings.lengthUnit)
  const markup = useMarkup()
  const exportActions = useExport(drawing, runWork, {
    hasMarks: markup.count > 0 || measure.shown !== null,
    unit: measure.unit,
  })
  const textSearch = useTextSearch(runWork)
  const { layouts, activeId } = useEngineState(layoutState)
  const currentBackground = useEngineState(background)
  const isOpened = state.status === 'opened'
  const prompt = measure.prompt ?? markup.prompt
  const isCommandRunning = prompt !== null
  const { closeButtonRef, ...fullView } = useFullView(isWideDrawing)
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
      run: async () => {
        await switchBackground(next)
        // 흑백은 지금 도면을 보는 동안에만
        if (next === 'mono') return
        const backgrounds = { ...settings.backgrounds, [getActiveSpace()]: next }
        updateSetting({ name: 'backgrounds', value: backgrounds })
      },
    })

  const openFullView = (event: MouseEvent<HTMLElement>) => {
    panels.setIsSheetOpen(false)
    fullView.open(event)
  }

  useHotkey('KeyF', fitDrawing, { isEnabled: isOpened })
  useHotkey('KeyP', exportActions.printDrawing, { withCtrl: true, isEnabled: isOpened && !isCommandRunning })

  return {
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
    activeLayoutId: activeId,
    background: currentBackground,
    selectLayout,
    selectBackground,
  }
}
