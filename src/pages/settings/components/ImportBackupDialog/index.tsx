import { useId, useState } from 'react'
import { Checkbox } from '@/components/common/Checkbox'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { toast } from '@/components/ui/toast'
import { IMPORT_FAILURE_MESSAGE } from '@/constants/backup'
import { useImportBackup } from '@/queries/backup/mutations'
import type { OpenedBackup } from '@/services/backup/importBackup'
import type { ImportResult } from '@/types/backup'
import { describePreview } from '@/utils/backupText'
import { formatCounts } from '@/utils/folderTree'

type Props = { opened: OpenedBackup; isOpen: boolean; onClose: () => void }

function showResult({ addedFolderCount, addedDrawingCount, keptDrawingCount }: ImportResult) {
  const added = formatCounts({ folderCount: addedFolderCount, drawingCount: addedDrawingCount })
  toast.add({
    type: 'success',
    title: '백업을 가져왔어요',
    description: [
      added ? `${added} 추가` : '새로 추가한 도면 없음',
      keptDrawingCount > 0 && `이미 있던 도면 ${keptDrawingCount}개`,
    ]
      .filter(Boolean)
      .join(', '),
  })
}

export function ImportBackupDialog({ opened, isOpen, onClose }: Props) {
  const importBackup = useImportBackup()
  const keepId = useId()
  const [keepsDeviceMarks, setKeepsDeviceMarks] = useState(false)

  const { preview } = opened
  const { lines, isBlocked } = describePreview(preview, keepsDeviceMarks)

  const handleConfirm = async () => {
    try {
      showResult(await importBackup.mutateAsync({ opened, keepsDeviceMarks }))
    } catch (error) {
      console.error(error)
      toast.add({ type: 'error', ...IMPORT_FAILURE_MESSAGE })
    }
    onClose()
  }

  return (
    <ConfirmDialog
      title="백업을 가져올까요?"
      confirmLabel={importBackup.isPending ? '가져오는 중' : '가져오기'}
      isOpen={isOpen}
      isPending={importBackup.isPending}
      isConfirmDisabled={isBlocked}
      onOpenChange={() => !importBackup.isPending && onClose()}
      onConfirm={() => void handleConfirm()}
      options={
        preview.replacedMarkCount > 0 && (
          <label htmlFor={keepId} className="mt-3 flex cursor-pointer items-center gap-3 dense:gap-2">
            <Checkbox
              id={keepId}
              checked={keepsDeviceMarks}
              disabled={importBackup.isPending}
              onChange={(event) => setKeepsDeviceMarks(event.target.checked)}
            />
            마크업은 이 기기 것을 그대로 두기
          </label>
        )
      }
    >
      <span className="block font-medium break-all text-foreground">{opened.name}</span>
      {lines.map((line) => (
        <span key={line} className="block tabular-nums">
          {line}
        </span>
      ))}
    </ConfirmDialog>
  )
}
