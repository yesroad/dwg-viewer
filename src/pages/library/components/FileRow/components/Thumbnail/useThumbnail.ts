import { useCallback } from 'react'

export function useThumbnail(image: Blob) {
  const showImage = useCallback(
    (element: HTMLImageElement) => {
      const url = URL.createObjectURL(image)
      element.src = url
      return () => URL.revokeObjectURL(url)
    },
    [image],
  )

  return { showImage }
}
