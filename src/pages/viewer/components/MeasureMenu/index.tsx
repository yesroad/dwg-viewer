import { useId, type ReactElement } from 'react'
import { LineSegmentsIcon, PolygonIcon, RulerIcon } from '@phosphor-icons/react'
import { Checkbox } from '@/components/common/Checkbox'
import { IconBox } from '@/components/common/IconBox'
import { ListRow } from '@/components/common/ListRow'
import { Segments } from '@/components/common/Segments'
import { Sheet } from '@/components/common/Sheet'
import { TermTip } from '@/components/common/TermTip'
import { MEASURE_LABEL } from '@/constants/measure'
import { LENGTH_UNIT_SEGMENTS } from '@/constants/unit'
import type { Measure } from '@/pages/viewer/hooks/useMeasure'
import { useMeasureMenu } from './useMeasureMenu'

type Props = {
  trigger: ReactElement
  measure: Measure
  // PC의 도구 막대에서만 글쇠로 엶. 휴대폰의 도구 막대도 함께 그려져 있어, 둘 다 들으면 창이 두 개 뜸
  isHotkeyOn?: boolean
}

const KINDS = [
  { kind: 'distance', description: '두 점 사이', Icon: RulerIcon },
  { kind: 'path', description: '꺾인 경로를 따라. 구간별 길이와 합계', Icon: LineSegmentsIcon },
  { kind: 'area', description: '여러 점으로 둘러싼 곳. ㎡와 평', Icon: PolygonIcon },
] as const

export function MeasureMenu({ trigger, measure, isHotkeyOn = false }: Props) {
  const snapId = useId()
  const { isOpen, setIsOpen, selectKind } = useMeasureMenu(measure, isHotkeyOn)

  const { isSnapOn, setIsSnapOn, unit, setUnit } = measure

  return (
    <Sheet title="측정" trigger={trigger} isOpen={isOpen} onOpenChange={setIsOpen}>
      {KINDS.map(({ kind, description, Icon }) => (
        <ListRow
          key={kind}
          leading={<IconBox Icon={Icon} className="group-hover/row:bg-border" />}
          label={MEASURE_LABEL[kind]}
          description={description}
          onClick={() => selectKind(kind)}
        />
      ))}
      <div className="mt-1 border-t pt-1">
        <ListRow
          render={(props) => <label htmlFor={snapId} {...props} />}
          label="객체 스냅"
          description="가까운 끝점, 교차점, 중간점에 붙어요"
          trailing={
            <>
              <TermTip termId="osnap" />
              <Checkbox
                id={snapId}
                aria-label="객체 스냅"
                checked={isSnapOn}
                onChange={(event) => setIsSnapOn(event.target.checked)}
              />
            </>
          }
        />
        <div className="flex min-h-row items-center justify-between gap-3 px-gutter py-2 dense:py-1">
          <span className="font-medium">단위</span>
          <Segments label="단위" segments={LENGTH_UNIT_SEGMENTS} value={unit} onChange={setUnit} />
        </div>
        <p className="px-gutter pt-1 pb-3 text-xs text-muted-foreground">
          도면의 숫자 1을 1 {unit}로 보고 계산해요. 측정값은 참고용이에요. 정확한 치수는 도면에 적힌 값으로 확인하세요.
        </p>
      </div>
    </Sheet>
  )
}
