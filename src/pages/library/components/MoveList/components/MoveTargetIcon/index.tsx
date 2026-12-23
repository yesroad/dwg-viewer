import type { Icon } from '@phosphor-icons/react'
import { IconBox } from '@/components/common/IconBox'
import { MOVE_LIST_MAX_INDENT } from '@/constants/limits'

type Props = { depth: number; Icon: Icon }

export function MoveTargetIcon({ depth, Icon: TargetIcon }: Props) {
  return (
    <>
      {Array.from({ length: Math.min(depth, MOVE_LIST_MAX_INDENT) }, (_, level) => (
        <span key={level} className="w-3 shrink-0 dense:w-2" />
      ))}
      <IconBox Icon={TargetIcon} />
    </>
  )
}
