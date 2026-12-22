import { ShareNetworkIcon, type Icon as PhosphorIcon } from '@phosphor-icons/react'
import { IconBox } from '@/components/common/IconBox'
import { ListRow } from '@/components/common/ListRow'
import { Button } from '@/components/ui/button'

type Props = {
  Icon: PhosphorIcon
  label: string
  description: string
  onSave: () => void
  // 이 기기에서 공유할 수 없는 파일이면 뺌
  onShare?: () => void
  // 도곽별에서 고른 장이 없을 때
  isDisabled?: boolean
  // 고른 장이 한 번에 공유할 수 있는 수를 넘었을 때 그 수
  exceededShareLimit?: number
}

export function ExportRow({ Icon, label, description, onSave, onShare, isDisabled, exceededShareLimit }: Props) {
  const isShareBlocked = !!onShare && exceededShareLimit !== undefined

  return (
    <ListRow
      isStatic
      leading={<IconBox Icon={Icon} />}
      label={label}
      description={isShareBlocked ? `공유는 한 번에 ${exceededShareLimit}장까지` : description}
      trailing={
        <span className="flex shrink-0 gap-1">
          {onShare && (
            <Button
              variant="secondary"
              size="icon"
              aria-label={`${label} 공유`}
              disabled={isDisabled || isShareBlocked}
              onClick={onShare}
            >
              <ShareNetworkIcon />
            </Button>
          )}
          <Button variant="secondary" size="sm" aria-label={`${label} 저장`} disabled={isDisabled} onClick={onSave}>
            저장
          </Button>
        </span>
      }
    />
  )
}
