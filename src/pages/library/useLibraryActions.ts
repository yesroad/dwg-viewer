import { toast } from '@/components/ui/toast'
import { ORIGINAL_SAVED_TITLE, SHARE_FAILURE_MESSAGE } from '@/constants/fileOutput'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useUpdateDrawing } from '@/queries/drawing/mutations'
import { useReadOriginalFile } from '@/queries/drawing/queries'
import { useUpdateFolder } from '@/queries/folder/mutations'
import { canDownloadFile, downloadFile } from '@/services/files'
import { canShareFile, shareFiles } from '@/services/share'
import type { StorageError } from '@/services/storageError'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { getPathText } from '@/utils/folderTree'
import type { LibraryDialog } from './useLibraryDialog'

export type LibraryActions = ReturnType<typeof useLibraryActions>

const showError = (error: StorageError) => toast.add({ type: 'error', ...STORAGE_ERROR_MESSAGE[error.reason] })

function share(file: File) {
  shareFiles([file]).catch((error: unknown) => {
    console.error(error)
    toast.add({ type: 'error', ...SHARE_FAILURE_MESSAGE })
  })
}

// 내려받지 못하는 기기에서는 "파일에 저장"이 들어 있는 공유 창으로 대신하는 방식
function save(file: File) {
  if (!canDownloadFile()) {
    share(file)
    return
  }
  downloadFile(file)
  toast.add({ type: 'success', title: ORIGINAL_SAVED_TITLE, description: file.name })
}

export function useLibraryActions(folders: Folder[], openDialog: (dialog: LibraryDialog) => void) {
  const updateDrawing = useUpdateDrawing()
  const updateFolder = useUpdateFolder()
  const readOriginalFile = useReadOriginalFile()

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

    saveOriginal: ({ hash }: Drawing) => void readOriginalFile(hash).then(save, showError),

    canShareOriginal: ({ name }: Drawing) => canShareFile(name),

    shareOriginal: ({ hash }: Drawing) => void readOriginalFile(hash).then(share, showError),

    askNewFolder: (parentId: string | null, drawingToMove?: Drawing) =>
      openDialog({ type: 'newFolder', parentId, drawingToMove }),
    askRenameFolder: (folder: Folder) => openDialog({ type: 'renameFolder', folder }),
    askRemoveFolder: (folder: Folder) => openDialog({ type: 'removeFolder', folder }),
    askRemoveDrawing: (drawing: Drawing) => openDialog({ type: 'removeDrawing', drawing }),
    showOpenFailure: (drawing: Drawing) => openDialog({ type: 'openFailure', drawing }),
  }
}
