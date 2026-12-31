import { useEffect, useState } from 'react'
import { LARGE_DRAWING_BYTES } from '@/constants/limits'
import { useGetDrawingDetail } from '@/queries/drawing/queries'
import { closeKeptDrawing, isKept } from '@/services/keptDrawing'

export function useSavedDrawing(hash: string) {
  const { data: drawing } = useGetDrawingDetail(hash)

  const [isLargeConfirmed, setIsLargeConfirmed] = useState(false)
  const [startedAt, setStartedAt] = useState(() => Date.now())

  // 요약은 이 기기에서 한 번이라도 다 열었을 때 남는 자료
  const isLarge = drawing !== null && drawing.size >= LARGE_DRAWING_BYTES && !drawing.summary

  // 큰 도면을 열지 묻는 동안 앞 도면의 메모리가 비워지게, 열기 전에 닫음
  useEffect(() => {
    if (!isKept(hash)) closeKeptDrawing()
  }, [hash])

  const confirmLarge = () => {
    setStartedAt(Date.now())
    setIsLargeConfirmed(true)
  }

  return { drawing, shouldConfirm: isLarge && !isLargeConfirmed, confirmLarge, startedAt }
}
