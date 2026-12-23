import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toast } from '@/components/ui/toast'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { readAnnotation } from '@/engine/annotation'
import { captureThumbnail } from '@/engine/capture'
import { openDrawing } from '@/engine/drawing'
import { OpenError } from '@/engine/openError'
import { annotationVersion } from '@/engine/status'
import { readSummary } from '@/engine/summary'
import { useSaveAnnotation } from '@/queries/annotation/mutations'
import { useGetAnnotation } from '@/queries/annotation/queries'
import { useUpdateDrawing } from '@/queries/drawing/mutations'
import type { DrawingDetail } from '@/types/drawing'
import type { OpenErrorReason, SpaceBackgrounds } from '@/types/engine'

type OpenState = { status: 'loading' | 'opened' } | { status: 'failed'; reason: OpenErrorReason }

export function useOpenDrawing(
  { hash, format, file, thumbnail, openFailure }: DrawingDetail,
  backgrounds: SpaceBackgrounds,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { data: annotation } = useGetAnnotation(hash)
  const { mutate: updateDrawing } = useUpdateDrawing()
  const { mutate: saveAnnotation } = useSaveAnnotation()

  const [state, setState] = useState<OpenState>({ status: 'loading' })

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

  // 바꿀 때마다 바로 저장. 모아 두었다가 저장하면 앱을 갑자기 닫을 때 잃음
  const save = useEffectEvent(() =>
    saveAnnotation(
      { hash, ...readAnnotation() },
      { onError: (error) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] }) },
    ),
  )

  useEffect(() => {
    const controller = new AbortController()
    if (containerRef.current) void open(containerRef.current, controller.signal)
    return () => controller.abort()
  }, [])

  useEffect(() => annotationVersion.subscribe(save), [])

  return { containerRef, state }
}
