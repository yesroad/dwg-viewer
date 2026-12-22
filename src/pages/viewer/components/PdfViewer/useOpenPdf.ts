import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toast } from '@/components/ui/toast'
import { OpenError } from '@/engine/openError'
import { openDocument } from '@/pdf/document'
import { createPages, type PdfPages } from '@/pdf/pages'
import { useUpdateDrawing } from '@/queries/drawing/mutations'
import type { DrawingDetail } from '@/types/drawing'
import type { OpenErrorReason } from '@/types/engine'

type OpenState =
  | { status: 'loading' }
  | { status: 'locked'; isWrong: boolean; submit: (password: string) => void }
  | { status: 'opened'; pages: PdfPages }
  | { status: 'failed'; reason: OpenErrorReason }

const UNDRAWN_MESSAGE = {
  title: '이 쪽을 볼 수 없어요',
  description: '파일에서 이 쪽이 손상됐거나 기기의 메모리가 부족할 수 있어요. 다른 쪽은 그대로 볼 수 있어요.',
}

export function useOpenPdf({ hash, file, thumbnail, openFailure }: DrawingDetail) {
  const containerRef = useRef<HTMLDivElement>(null)
  const updateDrawing = useUpdateDrawing()

  const [state, setState] = useState<OpenState>({ status: 'loading' })

  const open = useEffectEvent(async (host: HTMLElement, signal: AbortSignal) => {
    let isLocked = false
    const handleLocked = (submit: (password: string) => void, isWrong: boolean) => {
      isLocked = true
      setState({ status: 'locked', isWrong, submit })
    }
    const handleDrawError = (error: unknown) => {
      if (signal.aborted) return
      console.error(error)
      toast.add({ type: 'error', ...UNDRAWN_MESSAGE })
    }

    let pages: PdfPages
    try {
      const pdf = await openDocument({ content: await file.arrayBuffer(), onLocked: handleLocked, signal })
      signal.throwIfAborted()
      pages = createPages({ pdf, host, onError: handleDrawError, signal })
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      const reason = error instanceof OpenError ? error.reason : 'unknown'
      setState({ status: 'failed', reason })
      if (reason === 'damaged') updateDrawing.mutate({ hash, openFailure: 'damaged' })
      return
    }
    setState({ status: 'opened', pages })
    if (openFailure) updateDrawing.mutate({ hash, openFailure: null })
    const isDrawn = await pages.turnTo(1)
    // 비밀번호가 걸린 PDF는 목록에서 내용이 보이지 않게 그림을 남기지 않음
    if (isDrawn && !isLocked && !thumbnail) updateDrawing.mutate({ hash, thumbnail: await pages.captureThumbnail() })
  })

  useEffect(() => {
    const controller = new AbortController()
    if (containerRef.current) void open(containerRef.current, controller.signal)
    return () => controller.abort()
  }, [])

  return { containerRef, state }
}
