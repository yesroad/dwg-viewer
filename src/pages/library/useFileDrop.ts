import { useEffect, useEffectEvent, useState } from 'react'

const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false

export function useFileDrop(onDrop: (files: File[]) => void) {
  const [isDragging, setIsDragging] = useState(false)
  const handleFiles = useEffectEvent(onDrop)

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }

    // 막지 않으면 브라우저가 앱을 떠나 놓은 파일을 열거나 내려받음
    const handleDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      setIsDragging(true)
    }
    const handleDragLeave = (event: DragEvent) => {
      if (event.relatedTarget === null) setIsDragging(false)
    }
    const handleDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      setIsDragging(false)
      handleFiles([...(event.dataTransfer?.files ?? [])])
    }

    window.addEventListener('dragover', handleDragOver, options)
    window.addEventListener('dragleave', handleDragLeave, options)
    window.addEventListener('drop', handleDrop, options)
    return () => controller.abort()
  }, [])

  return isDragging
}
