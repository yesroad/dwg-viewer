import { zoomPercent } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'

export function ZoomPercent() {
  return <span title="전체 보기를 100%로 본 배율">{useEngineState(zoomPercent)}%</span>
}
