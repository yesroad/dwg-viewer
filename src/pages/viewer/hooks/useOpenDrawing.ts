import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { KEPT_DRAWING_MAX_BYTES } from '@/constants/limits'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { readAnnotation } from '@/engine/annotation'
import { captureThumbnail } from '@/engine/capture'
import { openDrawing, pauseDrawing, resumeDrawing } from '@/engine/drawing'
import { OpenError } from '@/engine/openError'
import { annotationVersion } from '@/engine/status'
import { readSummary } from '@/engine/summary'
import { useSaveAnnotation } from '@/queries/annotation/mutations'
import { useGetAnnotation } from '@/queries/annotation/queries'
import { useUpdateDrawing } from '@/queries/drawing/mutations'
import { drawingQueries } from '@/queries/drawing/queries'
import { isKept, keepDrawing, takeKeptDrawing } from '@/services/keptDrawing'
import type { DrawingDetail } from '@/types/drawing'
import type { OpenErrorReason, SpaceBackgrounds } from '@/types/engine'

type OpenState = { status: 'loading' | 'opened' } | { status: 'failed'; reason: OpenErrorReason }

type Options = {
  backgrounds: SpaceBackgrounds
  // 배치를 바꾸거나 이미지를 만드는 중인지
  isWorking: boolean
}

export function useOpenDrawing(
  { hash, size, format, file, thumbnail, openFailure }: DrawingDetail,
  { backgrounds, isWorking }: Options,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  const { data: annotation } = useGetAnnotation(hash)
  const { mutate: updateDrawing } = useUpdateDrawing()
  const { mutate: saveAnnotation } = useSaveAnnotation()

  const [state, setState] = useState<OpenState>(() => ({ status: isKept(hash) ? 'opened' : 'loading' }))

  // 목록에 보일 썸네일과 요약은 처음 열었을 때와 실패 표시를 지울 때만 저장
  const saveResult = async () => {
    if (thumbnail && openFailure === null) return
    const summary = readSummary()
    updateDrawing({ hash, summary, thumbnail: await captureThumbnail(), openFailure: null })
  }

  const open = useEffectEvent(async (container: HTMLElement, signal: AbortSignal) => {
    try {
      await openDrawing({ container, format, content: await file.arrayBuffer(), backgrounds, annotation, signal })
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      const reason = error instanceof OpenError ? error.reason : 'unknown'
      setState({ status: 'failed', reason })
      if (reason === 'damaged') updateDrawing({ hash, openFailure: 'damaged' })
      return
    }
    setState({ status: 'opened' })
    await saveResult()
  })

  const start = useEffectEvent((container: HTMLElement): AbortController => {
    const kept = takeKeptDrawing(hash)
    if (kept) {
      resumeDrawing(container, annotation)
      return kept
    }
    const controller = new AbortController()
    void open(container, controller.signal)
    return controller
  })

  // 같은 도면을 다시 열 때 바로 보이도록, 다 연 도면은 닫지 않고 남겨 둠
  const leave = useEffectEvent((controller: AbortController) => {
    const isRemoved = queryClient.getQueryData(drawingQueries.getDetail(hash).queryKey) === null
    if (state.status !== 'opened' || isWorking || isRemoved || size > KEPT_DRAWING_MAX_BYTES) {
      controller.abort()
      return
    }
    pauseDrawing()
    keepDrawing({ hash, controller })
  })

  // 바꿀 때마다 바로 저장. 모아 두었다가 저장하면 앱을 갑자기 닫을 때 잃음
  const save = useEffectEvent(() =>
    saveAnnotation(
      { hash, ...readAnnotation() },
      { onError: (error) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] }) },
    ),
  )

  useEffect(() => {
    const controller = containerRef.current && start(containerRef.current)
    return () => {
      if (controller) leave(controller)
    }
  }, [])

  useEffect(() => annotationVersion.subscribe(save), [])

  return { containerRef, state }
}
