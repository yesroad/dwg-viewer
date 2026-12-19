import { useState } from 'react'

export function useMeasure() {
  const [isMeasuring, setIsMeasuring] = useState(false)

  const measureDistance = async () => {
    const measure = await import('@/engine/measure')
    setIsMeasuring(true)
    await measure.measureDistance()
    setIsMeasuring(false)
  }

  return { isMeasuring, measureDistance }
}
