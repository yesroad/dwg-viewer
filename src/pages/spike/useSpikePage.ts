import { useEffect, useRef, useState } from 'react'
import type * as DrawingEngine from '@/engine/drawing'

type Status = 'empty' | 'opening' | 'opened' | 'failed'

export function useSpikePage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<typeof DrawingEngine>(null)

  const [status, setStatus] = useState<Status>('empty')

  const openFile = async (file: File) => {
    if (!containerRef.current) return
    setStatus('opening')
    try {
      const engine = await import('@/engine/drawing')
      engineRef.current = engine
      await engine.openDrawing(containerRef.current, file.name, await file.arrayBuffer())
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

  return { containerRef, status, openFile }
}
