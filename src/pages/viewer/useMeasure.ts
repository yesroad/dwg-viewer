import { useState } from 'react'
import { MEASURE_MIN_POINTS } from '@/constants/measure'
import { cancelMeasuring, clearMeasurement, finishMeasuring, startMeasuring } from '@/engine/measure'
import { measureDraft, measurement } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'
import { useHotkey } from '@/hooks/useHotkey'
import type { LengthUnit, MeasureKind } from '@/types/measure'

export function useMeasure(defaultUnit: LengthUnit) {
  const draft = useEngineState(measureDraft)
  const measured = useEngineState(measurement)

  const [unit, setUnit] = useState(defaultUnit)
  const [isSnapOn, setIsSnapOn] = useState(true)

  const isDraftShown = draft !== null && draft.points.length >= MEASURE_MIN_POINTS[draft.kind]

  useHotkey('Enter', finishMeasuring, { isEnabled: draft !== null && draft.canFinish })

  return {
    draft,
    isMeasuring: draft !== null,
    shown: isDraftShown ? draft : measured,
    unit,
    setUnit,
    isSnapOn,
    setIsSnapOn,
    start: (kind: MeasureKind) => void startMeasuring(kind, isSnapOn),
    finish: finishMeasuring,
    cancel: cancelMeasuring,
    clear: clearMeasurement,
  }
}

export type Measure = ReturnType<typeof useMeasure>
