import { Kbd } from '@/components/common/Kbd'
import { Button } from '@/components/ui/button'
import { MEASURE_LABEL } from '@/constants/measure'
import type { Measure } from '@/pages/viewer/useMeasure'
import type { MeasureDraft } from '@/types/measure'

type Props = Pick<Measure, 'finish' | 'cancel'> & { draft: MeasureDraft }

// 점을 받는 동안의 안내. 손으로 쓰는 화면에는 엔진의 입력 패널이 대신 뜸
export function MeasureGuide({ draft, finish, cancel }: Props) {
  return (
    <div className="flex min-w-0 items-center gap-1 pl-2 text-sm">
      <output className="min-w-0 truncate">
        <b className="font-semibold">측정: {MEASURE_LABEL[draft.kind]}</b>
        <span className="ml-2 text-muted-foreground">{draft.guide}</span>
      </output>
      {draft.kind === 'area' && (
        <Button variant="ghost" size="sm" className="shrink-0 gap-2 px-2" disabled={!draft.canFinish} onClick={finish}>
          완료 <Kbd>Enter</Kbd>
        </Button>
      )}
      <Button variant="ghost" size="sm" className="shrink-0 gap-2 px-2" onClick={cancel}>
        취소 <Kbd>Esc</Kbd>
      </Button>
    </div>
  )
}
