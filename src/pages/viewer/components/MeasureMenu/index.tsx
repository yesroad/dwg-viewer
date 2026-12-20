import { useId, useState, type ReactElement } from 'react'
import { PolygonIcon, RulerIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import { Segments } from '@/components/common/Segments'
import { Sheet } from '@/components/common/Sheet'
import { MEASURE_LABEL } from '@/constants/measure'
import { LENGTH_UNITS } from '@/constants/unit'
import { useHotkey } from '@/hooks/useHotkey'
import type { Measure } from '@/pages/viewer/useMeasure'
import { Checkbox } from '../Checkbox'

type Props = {
  trigger: ReactElement
  measure: Measure
  // PC의 도구 막대에서만 글쇠로 엶. 휴대폰의 도구 막대도 함께 그려져 있어, 둘 다 들으면 창이 두 개 뜸
  isHotkeyOn?: boolean
}

const KINDS = [
  { kind: 'distance', description: '두 점 사이', Icon: RulerIcon },
  { kind: 'area', description: '여러 점으로 둘러싼 곳. ㎡와 평', Icon: PolygonIcon },
] as const

const UNIT_SEGMENTS = LENGTH_UNITS.map((unit) => ({ id: unit, label: unit }))

export function MeasureMenu({ trigger, measure, isHotkeyOn = false }: Props) {
  const snapId = useId()
  const [isOpen, setIsOpen] = useState(false)

  useHotkey('KeyM', () => setIsOpen(true), { isEnabled: isHotkeyOn })

  return (
    <Sheet title="측정" trigger={trigger} isOpen={isOpen} onOpenChange={setIsOpen}>
      {KINDS.map(({ kind, description, Icon }) => (
        <ListRow
          key={kind}
          leading={
            <span className="grid size-10 shrink-0 place-items-center rounded-control bg-muted text-[20px] group-hover/row:bg-border dense:size-7 dense:text-[15px]">
              <Icon />
            </span>
          }
          label={MEASURE_LABEL[kind]}
          description={description}
          onClick={() => {
            setIsOpen(false)
            measure.start(kind)
          }}
        />
      ))}
      <div className="mt-1 border-t pt-1">
        <ListRow
          render={(props) => <label htmlFor={snapId} {...props} />}
          label="객체 스냅"
          description="가까운 끝점, 교차점, 중간점에 붙어요"
          trailing={
            <Checkbox
              id={snapId}
              aria-label="객체 스냅"
              checked={measure.isSnapOn}
              onChange={(event) => measure.setIsSnapOn(event.target.checked)}
            />
          }
        />
        <div className="flex min-h-row items-center justify-between gap-3 px-gutter py-2 dense:py-1">
          <span className="font-medium">단위</span>
          <Segments label="단위" segments={UNIT_SEGMENTS} value={measure.unit} onChange={measure.setUnit} />
        </div>
        <p className="px-gutter pt-1 pb-3 text-xs text-muted-foreground">
          도면의 숫자 1을 1 {measure.unit}로 보고 계산해요. 측정값은 참고용이에요. 정확한 치수는 도면에 적힌 값으로
          확인하세요.
        </p>
      </div>
    </Sheet>
  )
}
