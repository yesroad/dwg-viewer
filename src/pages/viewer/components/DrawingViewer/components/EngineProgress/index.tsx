import { openProgress } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'
import { OpenProgress } from '@/pages/viewer/components/OpenProgress'

// 값이 바뀔 때마다 뷰어 전체를 다시 그리지 않게 여기서만 구독
export function EngineProgress({ startedAt }: { startedAt: number }) {
  return <OpenProgress percentage={useEngineState(openProgress)} startedAt={startedAt} />
}
