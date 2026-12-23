import { useRef, useState, type ChangeEvent } from 'react'
import type { OpenedBackup } from '@/services/backup/importBackup'
import { useBackup } from './useBackup'

export function useBackupRows() {
  const { isExporting, isOpening, save, share, open } = useBackup()
  const inputRef = useRef<HTMLInputElement>(null)

  const [opened, setOpened] = useState<OpenedBackup | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const pickFile = () => inputRef.current?.click()

  const handleFileChange = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0]
    // 같은 파일을 다시 골라도 알 수 있게 비움
    target.value = ''
    const next = file && (await open(file))
    if (!next) return
    setOpened(next)
    setIsDialogOpen(true)
  }

  return {
    isExporting,
    isOpening,
    save,
    share,
    inputRef,
    opened,
    isDialogOpen,
    pickFile,
    handleFileChange,
    closeDialog: () => setIsDialogOpen(false),
  }
}
