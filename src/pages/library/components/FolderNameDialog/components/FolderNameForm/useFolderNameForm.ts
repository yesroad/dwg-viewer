import { useState, type SubmitEvent } from 'react'
import { toast } from '@/components/ui/toast'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useUpdateDrawing } from '@/queries/drawing/mutations'
import { useCreateFolder, useUpdateFolder } from '@/queries/folder/mutations'
import { toStorageError } from '@/services/storageError'
import type { Folder } from '@/types/folder'
import { findFolderNameProblem, normalizeFolderName, type FolderNameProblem } from '@/utils/folderTree'
import type { LibraryDialog } from '@/pages/library/hooks/useLibraryDialog'

export type FolderNameTarget = Extract<LibraryDialog, { type: 'newFolder' | 'renameFolder' }>

const PROBLEM_TEXT: Record<FolderNameProblem, string> = {
  empty: '폴더 이름을 입력해 주세요.',
  tooLong: '폴더 이름은 40자까지 쓸 수 있어요.',
  duplicate: '같은 위치에 같은 이름의 폴더가 있어요.',
}

export function useFolderNameForm(target: FolderNameTarget, folders: Folder[], onClose: () => void) {
  const { mutateAsync: createFolder, isPending: isCreating } = useCreateFolder()
  const { mutateAsync: updateFolder, isPending: isRenaming } = useUpdateFolder()
  const { mutateAsync: updateDrawing, isPending: isMoving } = useUpdateDrawing()

  const renamed = target.type === 'renameFolder' ? target.folder : null
  const [name, setName] = useState(renamed?.name ?? '')
  const [problem, setProblem] = useState<FolderNameProblem | null>(null)

  const handleNameChange = (value: string) => {
    setName(value)
    setProblem(null)
  }

  const save = async () => {
    if (target.type === 'renameFolder') {
      await updateFolder({ id: target.folder.id, name })
      return '폴더 이름을 바꿨어요'
    }
    const folder = await createFolder({ name, parentId: target.parentId })
    if (!target.drawingToMove) return '폴더를 만들었어요'

    await updateDrawing({ hash: target.drawingToMove.hash, folderId: folder.id })
    return '새 폴더를 만들고 도면을 옮겼어요'
  }

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    const parentId = target.type === 'renameFolder' ? target.folder.parentId : target.parentId
    const nextProblem = findFolderNameProblem(folders, { id: renamed?.id ?? null, name, parentId })
    setProblem(nextProblem)
    if (nextProblem) return

    try {
      toast.add({ title: await save(), description: normalizeFolderName(name) })
    } catch (error) {
      toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[toStorageError(error).reason] })
    }
    onClose()
  }

  return {
    name,
    problemText: problem ? PROBLEM_TEXT[problem] : undefined,
    isSaving: isCreating || isRenaming || isMoving,
    handleNameChange,
    handleSubmit,
  }
}
