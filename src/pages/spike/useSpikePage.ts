import { useEffect, useRef, useState } from 'react'
import { toast } from '@/components/ui/toast'
import type * as DrawingEngine from '@/engine/drawing'
import { getDrawingFileAccept } from '@/services/files'
import { isDrawingFile } from '@/utils/drawingFile'
import { readMemory } from './readMemory'
import { useImageActions } from './useImageActions'
import { useLayouts } from './useLayouts'
import { useMeasure } from './useMeasure'
import { useWork } from './useWork'

type Status = 'empty' | 'opening' | 'opened' | 'failed'

async function fitDrawing() {
  const view = await import('@/engine/view')
  view.fitDrawing()
}

export function useSpikePage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<typeof DrawingEngine>(null)
  const { isWorking, runWork } = useWork()
  const { loadLayouts, ...layout } = useLayouts(runWork)
  const measure = useMeasure()

  const [status, setStatus] = useState<Status>('empty')
  const [fileName, setFileName] = useState('')
  const [openMs, setOpenMs] = useState<number>()
  const image = useImageActions(fileName, runWork)

  const openFile = async (file: File) => {
    const container = containerRef.current
    if (!container) return
    if (!isDrawingFile(file.name)) {
      toast.add({
        type: 'error',
        title: '파일을 열 수 없음',
        description: '도면 파일이 아님. DWG, DXF 파일만 열 수 있음.',
      })
      return
    }
    const startedAt = performance.now()
    setStatus('opening')
    try {
      const [engine, content] = await Promise.all([import('@/engine/drawing'), file.arrayBuffer()])
      engineRef.current = engine
      await engine.openDrawing(container, file.name, content)
      setOpenMs(performance.now() - startedAt)
      setFileName(file.name)
      await loadLayouts()
      setStatus('opened')
    } catch (error) {
      console.error(error)
      setStatus('failed')
    }
  }

  useEffect(() => {
    return () => {
      void engineRef.current?.closeDrawing()
    }
  }, [])

  return {
    containerRef,
    status,
    openMs,
    // 저장해 두지 않고 그릴 때마다 읽는 것은 크롬이 값을 천천히 새로 고치기 때문
    memory: status === 'opened' ? readMemory() : undefined,
    isDisabled: status !== 'opened' || isWorking || measure.isMeasuring,
    isWorking,
    fileAccept: getDrawingFileAccept(),
    openFile,
    fitDrawing,
    ...layout,
    ...measure,
    ...image,
  }
}
