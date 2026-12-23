import { toast } from '@/components/ui/toast'
import { BACKUP_ERROR_MESSAGE, EXPORT_FAILURE_MESSAGE, OPEN_FAILURE_MESSAGE } from '@/constants/backup'
import { SHARE_FAILURE_MESSAGE } from '@/constants/fileOutput'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useExportBackup, useOpenBackup } from '@/queries/backup/mutations'
import { useUpdateSetting } from '@/queries/setting/mutations'
import { BackupError } from '@/services/backup/backupError'
import { canDownloadFile, downloadFile } from '@/services/files'
import { canShareFile, shareFiles } from '@/services/share'
import { StorageError } from '@/services/storageError'

type Message = { title: string; description: string }

function getMessage(error: unknown, fallback: Message): Message {
  if (error instanceof BackupError) return BACKUP_ERROR_MESSAGE[error.problem]
  return error instanceof StorageError ? STORAGE_ERROR_MESSAGE[error.reason] : fallback
}

function showError(error: unknown, fallback: Message) {
  console.error(error)
  toast.add({ type: 'error', ...getMessage(error, fallback) })
}

const getNow = () => new Date().toISOString()

export function useBackup() {
  const { mutateAsync: exportBackup, isPending: isExporting } = useExportBackup()
  const { mutateAsync: openBackup, isPending: isOpening } = useOpenBackup()
  const { mutate: updateSetting } = useUpdateSetting()

  const markBackedUp = () => updateSetting({ name: 'lastBackupAt', value: getNow() })

  // 공유 창을 그냥 닫았으면 백업한 것으로 치지 않음
  const openShare = (file: File) =>
    void shareFiles([file]).then(
      (isShared) => isShared && markBackedUp(),
      (error: unknown) => showError(error, SHARE_FAILURE_MESSAGE),
    )

  // 누른 뒤 몇 초가 지나면 브라우저가 공유 창을 막아, 늦게 만들어지면 한 번 더 누르게 함
  const share = (file: File) => {
    if (navigator.userActivation.isActive) {
      openShare(file)
      return
    }
    const toastId = toast.add({
      title: '공유할 백업 파일을 준비했어요',
      timeout: 0,
      actionProps: {
        children: '공유',
        onClick: () => {
          toast.close(toastId)
          openShare(file)
        },
      },
    })
  }

  // 내려받지 못하는 기기에서는 "파일에 저장"이 들어 있는 공유 창으로 대신
  const save = (file: File) => {
    if (!canDownloadFile()) {
      share(file)
      return
    }
    downloadFile(file)
    markBackedUp()
    toast.add({ type: 'success', title: '백업 파일을 저장했어요', description: file.name })
  }

  // 만드는 사이 설정을 떠나도 끝나면 저장하거나 공유하게 약속으로 받음. mutate에 넘긴 함수는 화면이 없어지면 불리지 않음
  const run = (onReady: (file: File) => void) => async () => {
    try {
      onReady(await exportBackup())
    } catch (error) {
      showError(error, EXPORT_FAILURE_MESSAGE)
    }
  }

  return {
    isExporting,
    isOpening,
    save: run(save),
    share: canShareFile('백업.zip') ? run(share) : undefined,
    open: async (file: File) => {
      try {
        return await openBackup(file)
      } catch (error) {
        showError(error, OPEN_FAILURE_MESSAGE)
        return null
      }
    },
  }
}
