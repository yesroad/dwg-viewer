import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { captureThumbnail } from '@/engine/capture'
import { openDrawing } from '@/engine/drawing'
import { OpenError } from '@/engine/openError'
import { readSummary } from '@/engine/summary'
import { useUpdateDrawing } from '@/queries/drawing/mutations'
import type { DrawingDetail } from '@/types/drawing'
import type { OpenErrorReason, SpaceBackgrounds } from '@/types/engine'

type OpenState = { status: 'loading' | 'opened' } | { status: 'failed'; reason: OpenErrorReason }

export function useOpenDrawing(
  { hash, format, file, thumbnail, openFailure }: DrawingDetail,
  backgrounds: SpaceBackgrounds,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const updateDrawing = useUpdateDrawing()

  const [state, setState] = useState<OpenState>({ status: 'loading' })

  // 목록에 보일 썸네일과 요약은 처음 열었을 때와 실패 표시를 지울 때만 저장
  const saveResult = async () => {
    if (thumbnail && openFailure === null) return
    const summary = readSummary()
    updateDrawing.mutate({ hash, summary, thumbnail: await captureThumbnail(), openFailure: null })
  }

  const open = useEffectEvent(async (container: HTMLElement, signal: AbortSignal) => {
    try {
      await openDrawing({ container, format, content: await file.arrayBuffer(), backgrounds, signal })
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      const reason = error instanceof OpenError ? error.reason : 'unknown'
      setState({ status: 'failed', reason })
      if (reason === 'damaged') updateDrawing.mutate({ hash, openFailure: 'damaged' })
      return
    }
    setState({ status: 'opened' })
    await saveResult()
  })

  useEffect(() => {
    const controller = new AbortController()
    if (containerRef.current) void open(containerRef.current, controller.signal)
    return () => controller.abort()
  }, [])

  return { containerRef, state }
}
