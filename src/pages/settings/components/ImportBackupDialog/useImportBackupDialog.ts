import { useState } from 'react'
import { toast } from '@/components/ui/toast'
import { IMPORT_FAILURE_MESSAGE } from '@/constants/backup'
import { useImportBackup } from '@/queries/backup/mutations'
import type { OpenedBackup } from '@/services/backup/importBackup'
import type { ImportResult } from '@/types/backup'
import { describePreview } from '@/utils/backupText'
import { formatCounts } from '@/utils/folderTree'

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

export function useImportBackupDialog(opened: OpenedBackup, onClose: () => void) {
  const { mutateAsync, isPending } = useImportBackup()

  const [keepsDeviceMarks, setKeepsDeviceMarks] = useState(false)

  const { lines, isBlocked } = describePreview(opened.preview, keepsDeviceMarks)

  const handleConfirm = async () => {
    try {
      showResult(await mutateAsync({ opened, keepsDeviceMarks }))
    } catch (error) {
      console.error(error)
      toast.add({ type: 'error', ...IMPORT_FAILURE_MESSAGE })
    }
    onClose()
  }

  return { isPending, keepsDeviceMarks, setKeepsDeviceMarks, lines, isBlocked, handleConfirm }
}
