import { useId } from 'react'
import { Checkbox } from '@/components/common/Checkbox'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import type { OpenedBackup } from '@/services/backup/importBackup'
import { useImportBackupDialog } from './useImportBackupDialog'

type Props = { opened: OpenedBackup; isOpen: boolean; onClose: () => void }

export function ImportBackupDialog({ opened, isOpen, onClose }: Props) {
  const keepId = useId()
  const { isPending, keepsDeviceMarks, setKeepsDeviceMarks, lines, isBlocked, handleConfirm } = useImportBackupDialog(
    opened,
    onClose,
  )

  const { name, preview } = opened

  return (
    <ConfirmDialog
      title="백업을 가져올까요?"
      confirmLabel={isPending ? '가져오는 중' : '가져오기'}
      isOpen={isOpen}
      isPending={isPending}
      isConfirmDisabled={isBlocked}
      onOpenChange={() => !isPending && onClose()}
      onConfirm={() => void handleConfirm()}
      options={
        preview.replacedMarkCount > 0 && (
          <label htmlFor={keepId} className="mt-3 flex cursor-pointer items-center gap-3 dense:gap-2">
            <Checkbox
              id={keepId}
              checked={keepsDeviceMarks}
              disabled={isPending}
              onChange={(event) => setKeepsDeviceMarks(event.target.checked)}
            />
            마크업은 이 기기 것을 그대로 두기
          </label>
        )
      }
    >
      <span className="block font-medium break-all text-foreground">{name}</span>
      {lines.map((line) => (
        <span key={line} className="block tabular-nums">
          {line}
        </span>
      ))}
    </ConfirmDialog>
  )
}
