import { useUpdateSetting } from '@/queries/setting/mutations'
import type { LengthUnit } from '@/types/measure'

export function useUnitSection() {
  const { mutate } = useUpdateSetting()

  const changeUnit = (value: LengthUnit) => mutate({ name: 'lengthUnit', value })

  return { changeUnit }
}
