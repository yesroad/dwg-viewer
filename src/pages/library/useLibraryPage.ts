import { useRef, type ChangeEvent, type MouseEvent } from 'react'
import { MEDIA } from '@/constants/media'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useGetDrawingList } from '@/queries/drawing/queries'
import { useGetFolderList } from '@/queries/folder/queries'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { DRAWING_FILE_ACCEPT, TOUCH_FILE_ACCEPT } from '@/utils/drawingFile'
import { useFileDrop } from './useFileDrop'
import { useFolderLocation } from './useFolderLocation'
import { useLibraryActions } from './useLibraryActions'
import { useLibraryDialog } from './useLibraryDialog'
import { useLibraryList } from './useLibraryList'
import { useOpenFiles } from './useOpenFiles'
import { useSharedFiles } from './useSharedFiles'

export function useLibraryPage() {
  const { data: drawings } = useGetDrawingList()
  const { data: folders } = useGetFolderList()
  const { folderId, enterFolder, leaveRemoved, ...location } = useFolderLocation(folders)
  const list = useLibraryList(drawings, folders, folderId)
  const dialog = useLibraryDialog()
  const actions = useLibraryActions(folders, dialog.openDialog)
  const { isAdding, openFiles } = useOpenFiles({
    drawings,
    folders,
    folderId,
    onOpenFailure: actions.showOpenFailure,
  })
  const isTouch = useMediaQuery(MEDIA.touch)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const replacedRef = useRef<Drawing>(undefined)

  // 최근 탭에서 연 파일은 폴더 없이 들어감
  const targetFolderId = list.tab === 'folder' ? folderId : null

  const isDragging = useFileDrop((files) => void openFiles(files, targetFolderId))
  useSharedFiles((files) => void openFiles(files, null))

  const pickFiles = (replaced?: Drawing) => {
    replacedRef.current = replaced
    fileInputRef.current?.click()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])]
    const replaced = replacedRef.current
    // 같은 파일을 다시 골라도 change 이벤트가 나게 하는 초기화
    event.target.value = ''
    void openFiles(files, replaced ? replaced.folderId : targetFolderId, replaced)
  }

  const handleEnterFolder = (id: string, event: MouseEvent) => {
    list.setQuery('')
    list.setTab('folder')
    enterFolder(id, event)
  }

  const handleReopen = (drawing: Drawing) => {
    dialog.closeDialog()
    pickFiles(drawing)
  }

  const handleFolderRemoved = (folder: Folder, folderIds: string[]) => {
    const removed = drawings.filter((drawing) => drawing.folderId !== null && folderIds.includes(drawing.folderId))
    leaveRemoved({ hashes: removed.map((drawing) => drawing.hash), folderIds, parentId: folder.parentId })
  }

  return {
    ...location,
    drawings,
    folders,
    folderId,
    list,
    dialog,
    actions,
    fileInputRef,
    fileAccept: isTouch ? TOUCH_FILE_ACCEPT : DRAWING_FILE_ACCEPT,
    isAdding,
    isDragging,
    pickFiles,
    handleFileChange,
    handleEnterFolder,
    handleReopen,
    handleDrawingsRemoved: (hashes: string[]) => leaveRemoved({ hashes }),
    handleFolderRemoved,
  }
}
