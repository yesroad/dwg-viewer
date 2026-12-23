import type { MouseEvent } from 'react'
import { FolderIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import type { Folder } from '@/types/folder'
import type { LibraryActions } from '@/pages/library/hooks/useLibraryActions'
import { FolderMenu } from '../FolderMenu'
import { RowIcon } from '../RowIcon'

type Props = {
  folder: Folder
  folders: Folder[]
  description: string
  actions: LibraryActions
  onEnter: (event: MouseEvent) => void
}

export function FolderRow({ folder, folders, description, actions, onEnter }: Props) {
  return (
    <li className="group relative flex items-center">
      <ListRow
        className="min-w-0 flex-1"
        leading={
          <RowIcon>
            <FolderIcon />
          </RowIcon>
        }
        label={folder.name}
        title={folder.name}
        description={<span className="tabular-nums">{description}</span>}
        onClick={onEnter}
      />
      <FolderMenu folder={folder} folders={folders} actions={actions} />
    </li>
  )
}
