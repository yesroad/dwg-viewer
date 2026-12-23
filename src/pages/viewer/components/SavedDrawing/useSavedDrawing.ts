import { useState } from 'react'
import { LARGE_DRAWING_BYTES } from '@/constants/limits'
import { useGetDrawingDetail } from '@/queries/drawing/queries'

export function useSavedDrawing(hash: string) {
  const { data: drawing } = useGetDrawingDetail(hash)

  const [isLargeConfirmed, setIsLargeConfirmed] = useState(false)

  // 요약은 이 기기에서 한 번이라도 다 열었을 때 남는 자료
  const isLarge = drawing !== null && drawing.size >= LARGE_DRAWING_BYTES && !drawing.summary

  return { drawing, shouldConfirm: isLarge && !isLargeConfirmed, confirmLarge: () => setIsLargeConfirmed(true) }
}
