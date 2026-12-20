import { toast } from '@/components/ui/toast'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useUpdateDrawing } from '@/queries/drawing/mutations'
import { useUpdateFolder } from '@/queries/folder/mutations'
import { shareOrDownloadFile } from '@/services/share'
import type { StorageError } from '@/services/storageError'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { getPathText } from '@/utils/folderTree'
import type { LibraryDialog } from './useLibraryDialog'

export type LibraryActions = ReturnType<typeof useLibraryActions>

const showError = (error: StorageError) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] })

export function useLibraryActions(folders: Folder[], openDialog: (dialog: LibraryDialog) => void) {
  const updateDrawing = useUpdateDrawing()
  const updateFolder = useUpdateFolder()

  const showMoved = (title: string, parentId: string | null) =>
    toast.add({ title, description: getPathText(folders, parentId) })

  return {
    markOpened: ({ hash }: Drawing) =>
      updateDrawing.mutate({ hash, openedAt: new Date().toISOString() }, { onError: showError }),

    moveDrawing: ({ hash }: Drawing, folderId: string | null) =>
      updateDrawing.mutate(
        { hash, folderId },
        { onSuccess: () => showMoved('도면을 옮겼어요', folderId), onError: showError },
      ),

    moveFolder: ({ id }: Folder, parentId: string | null) =>
      updateFolder.mutate(
        { id, parentId },
        { onSuccess: () => showMoved('폴더를 옮겼어요', parentId), onError: showError },
      ),

    shareDrawing: async ({ name, file }: Drawing) => {
      if (!file) return

      const result = await shareOrDownloadFile(new File([file], name))
      if (result === 'downloaded') toast.add({ title: '원본 파일을 내려받았어요' })
    },

    askNewFolder: (parentId: string | null, drawingToMove?: Drawing) =>
      openDialog({ type: 'newFolder', parentId, drawingToMove }),
    askRenameFolder: (folder: Folder) => openDialog({ type: 'renameFolder', folder }),
    askRemoveFolder: (folder: Folder) => openDialog({ type: 'removeFolder', folder }),
    askRemoveDrawing: (drawing: Drawing) => openDialog({ type: 'removeDrawing', drawing }),
    showOpenFailure: (drawing: Drawing) => openDialog({ type: 'openFailure', drawing }),
  }
}
