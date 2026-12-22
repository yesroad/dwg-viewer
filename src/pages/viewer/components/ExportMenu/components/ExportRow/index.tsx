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
}

export function ExportRow({ Icon, label, description, onSave, onShare, isDisabled }: Props) {
  return (
    <ListRow
      isStatic
      leading={<IconBox Icon={Icon} />}
      label={label}
      description={description}
      trailing={
        <span className="flex shrink-0 gap-1">
          {onShare && (
            <Button
              variant="secondary"
              size="icon"
              aria-label={`${label} 공유`}
              disabled={isDisabled}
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
