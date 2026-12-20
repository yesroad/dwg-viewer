import { ShareNetworkIcon, type Icon as PhosphorIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import { Button } from '@/components/ui/button'

type Props = {
  Icon: PhosphorIcon
  label: string
  description: string
  onSave: () => void
  // 이 기기에서 공유할 수 없는 파일이면 뺌
  onShare?: () => void
}

export function ExportRow({ Icon, label, description, onSave, onShare }: Props) {
  return (
    <ListRow
      render={<div />}
      className="cursor-default hover:bg-transparent active:bg-transparent"
      leading={
        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-muted text-[20px] dense:size-7 dense:text-[15px]">
          <Icon />
        </span>
      }
      label={label}
      description={description}
      trailing={
        <span className="flex shrink-0 gap-1">
          {onShare && (
            <Button variant="secondary" size="icon" aria-label={`${label} 공유`} onClick={onShare}>
              <ShareNetworkIcon />
            </Button>
          )}
          <Button variant="secondary" size="sm" aria-label={`${label} 저장`} onClick={onSave}>
            저장
          </Button>
        </span>
      }
    />
  )
}
