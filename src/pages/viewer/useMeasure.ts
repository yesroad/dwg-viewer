import { useState } from 'react'
import { measureDistance } from '@/engine/measure'

export function useMeasure() {
  const [isMeasuring, setIsMeasuring] = useState(false)

  const startMeasuring = async () => {
    setIsMeasuring(true)
    await measureDistance()
    setIsMeasuring(false)
  }

  return { isMeasuring, startMeasuring }
}
