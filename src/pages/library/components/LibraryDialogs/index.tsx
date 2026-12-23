import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { getSubtreeIds } from '@/utils/folderTree'
import type { LibraryDialog } from '@/pages/library/hooks/useLibraryDialog'
import { FolderNameDialog } from '../FolderNameDialog'
import { OpenFailureDialog } from '../OpenFailureDialog'
import { RemoveDrawingDialog } from '../RemoveDrawingDialog'
import { RemoveFolderDialog } from '../RemoveFolderDialog'

type Props = {
  dialog: LibraryDialog
  isOpen: boolean
  folders: Folder[]
  drawings: Drawing[]
  onClose: () => void
  onReopen: (drawing: Drawing) => void
  onDrawingsRemoved: (hashes: string[]) => void
  onFolderRemoved: (folder: Folder, folderIds: string[]) => void
}

export function LibraryDialogs({
  dialog,
  folders,
  drawings,
  onReopen,
  onDrawingsRemoved,
  onFolderRemoved,
  ...common
}: Props) {
  switch (dialog.type) {
    case 'newFolder':
    case 'renameFolder':
      return <FolderNameDialog {...common} target={dialog} folders={folders} />
    case 'removeFolder':
      return (
        <RemoveFolderDialog
          {...common}
          folder={dialog.folder}
          folders={folders}
          drawings={drawings}
          onRemoved={() => onFolderRemoved(dialog.folder, getSubtreeIds(folders, dialog.folder.id))}
        />
      )
    case 'removeDrawing':
      return (
        <RemoveDrawingDialog
          {...common}
          drawing={dialog.drawing}
          onRemoved={() => onDrawingsRemoved([dialog.drawing.hash])}
        />
      )
    case 'openFailure':
      return (
        <OpenFailureDialog
          {...common}
          drawing={dialog.drawing}
          onRemoved={() => onDrawingsRemoved([dialog.drawing.hash])}
          onReopen={() => onReopen(dialog.drawing)}
        />
      )
  }
}
