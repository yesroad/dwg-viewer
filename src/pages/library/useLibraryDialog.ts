import { useState } from 'react'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'

export type LibraryDialog =
  | { type: 'newFolder'; parentId: string | null; drawingToMove?: Drawing }
  | { type: 'renameFolder'; folder: Folder }
  | { type: 'removeFolder'; folder: Folder }
  | { type: 'removeDrawing'; drawing: Drawing }
  | { type: 'openFailure'; drawing: Drawing }

export function useLibraryDialog() {
  const [dialog, setDialog] = useState<LibraryDialog | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [openCount, setOpenCount] = useState(0)

  const openDialog = (next: LibraryDialog) => {
    setDialog(next)
    setIsOpen(true)
    setOpenCount((count) => count + 1)
  }

  // 내용을 바로 비우지 않는 것은 닫히는 동안 글이 사라져 보이기 때문
  const closeDialog = () => setIsOpen(false)

  return { dialog, isOpen, openCount, openDialog, closeDialog }
}
