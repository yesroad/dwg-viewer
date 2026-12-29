import type { MouseEvent } from 'react'
import { useGetDrawingList } from '@/queries/drawing/queries'
import { useGetFolderList } from '@/queries/folder/queries'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { useFileDrop } from './useFileDrop'
import { useFilePicker } from './useFilePicker'
import { useFolderLocation } from './useFolderLocation'
import { useLaunchedFiles } from './useLaunchedFiles'
import { useLibraryActions } from './useLibraryActions'
import { useLibraryDialog } from './useLibraryDialog'
import { useLibraryList } from './useLibraryList'
import { useOpenFiles } from './useOpenFiles'
import { useSharedFiles } from './useSharedFiles'

export function useLibraryPage() {
  const { data: drawings } = useGetDrawingList()
  const { data: folders } = useGetFolderList()
  const location = useFolderLocation(folders)
  const { folderId, enterFolder, leaveRemoved } = location
  const list = useLibraryList(drawings, folders, folderId)
  const { tab, setTab, setQuery } = list
  const dialogState = useLibraryDialog()
  const { openDialog, closeDialog } = dialogState
  const actions = useLibraryActions(folders, openDialog)
  const { showOpenFailure } = actions
  const { isAdding, openFiles } = useOpenFiles({ drawings, folders, folderId, onOpenFailure: showOpenFailure })

  // 최근 탭에서 연 파일은 폴더 없이 들어감
  const targetFolderId = tab === 'folder' ? folderId : null

  const picker = useFilePicker(
    (files, replaced) => void openFiles(files, replaced ? replaced.folderId : targetFolderId, { replaced }),
  )
  const { pickFiles } = picker
  const isDragging = useFileDrop((files) => void openFiles(files, targetFolderId))
  useSharedFiles((files) => void openFiles(files, null))
  useLaunchedFiles((files) => void openFiles(files, null, { isLaunched: true }))

  const handleEnterFolder = (id: string, event: MouseEvent) => {
    setQuery('')
    setTab('folder')
    enterFolder(id, event)
  }

  const handleReopen = (drawing: Drawing) => {
    closeDialog()
    pickFiles(drawing)
  }

  const handleFolderRemoved = (folder: Folder, folderIds: string[]) => {
    const removed = drawings.filter((drawing) => drawing.folderId !== null && folderIds.includes(drawing.folderId))
    leaveRemoved({ hashes: removed.map((drawing) => drawing.hash), folderIds, parentId: folder.parentId })
  }

  return {
    drawings,
    folders,
    location,
    list,
    picker,
    dialogState,
    actions,
    isAdding,
    isDragging,
    handleEnterFolder,
    handleReopen,
    handleDrawingsRemoved: (hashes: string[]) => leaveRemoved({ hashes }),
    handleFolderRemoved,
  }
}
