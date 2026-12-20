import { useState } from 'react'
import type { DrawingLayout } from '@/types/engine'
import type { RunWork } from './useWork'

export function useLayouts(runWork: RunWork) {
  const [layouts, setLayouts] = useState<DrawingLayout[]>([])
  const [activeLayoutId, setActiveLayoutId] = useState('')
  const [switchMs, setSwitchMs] = useState<number>()

  const loadLayouts = async () => {
    const layout = await import('@/engine/layout')
    setLayouts(layout.getLayouts())
    setActiveLayoutId(layout.getActiveLayoutId())
    setSwitchMs(undefined)
  }

  const switchLayout = (id: string) =>
    runWork('배치를 바꾸지 못했어요', async () => {
      const layout = await import('@/engine/layout')
      const startedAt = performance.now()
      await layout.switchLayout(id)
      setSwitchMs(performance.now() - startedAt)
      setActiveLayoutId(id)
    })

  return { layouts, activeLayoutId, switchMs, loadLayouts, switchLayout }
}
