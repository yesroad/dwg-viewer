import { Segments } from '@/components/common/Segments'
import { LENGTH_UNIT_SEGMENTS } from '@/constants/unit'
import { useUpdateSetting } from '@/queries/setting/mutations'
import type { LengthUnit } from '@/types/measure'
import { SectionTitle } from '../SectionTitle'

type Props = { unit: LengthUnit }

export function UnitSection({ unit }: Props) {
  const updateSetting = useUpdateSetting()

  return (
    <section>
      <SectionTitle>기본값</SectionTitle>
      {/* 폭이 아주 좁은 휴대폰에서는 전환이 다음 줄로 내려감 */}
      <div className="flex min-h-row flex-wrap items-center justify-between gap-x-3 gap-y-1 px-gutter py-2 dense:py-1">
        <span className="font-medium">측정 단위</span>
        <Segments
          label="측정 단위"
          segments={LENGTH_UNIT_SEGMENTS}
          value={unit}
          onChange={(value) => updateSetting.mutate({ name: 'lengthUnit', value })}
        />
      </div>
    </section>
  )
}
