import type { MouseEvent } from 'react'
import { FolderPlusIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import { StateMessage } from '@/components/common/StateMessage'
import { OPENABLE_FORMATS_TEXT } from '@/constants/fileFormat'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { countInside, formatCounts, getPathText } from '@/utils/folderTree'
import type { LibraryActions } from '@/pages/library/hooks/useLibraryActions'
import type { LibraryView } from '@/pages/library/hooks/useLibraryList'
import { FileRow } from '../FileRow'
import { FolderRow } from '../FolderRow'
import { RowIcon } from '../RowIcon'

type Props = {
  view: LibraryView
  rows: { folders: Folder[]; drawings: Drawing[] }
  folders: Folder[]
  drawings: Drawing[]
  folderId: string | null
  currentHash: string | undefined
  actions: LibraryActions
  onEnterFolder: (id: string, event: MouseEvent) => void
}

const OPEN_GUIDE = `${OPENABLE_FORMATS_TEXT} 파일을 열면 여기에 보여요.`

const EMPTY_MESSAGE = {
  search: { title: '검색 결과가 없어요', description: '이름의 일부만 입력해도 전체 폴더에서 찾아요.' },
  recent: { title: '최근에 연 도면이 없어요', description: OPEN_GUIDE },
  folder: { title: '빈 폴더예요', description: '파일을 열면 이 폴더에 들어가요. 있는 도면은 메뉴에서 옮길 수 있어요.' },
  top: { title: '도면이 없어요', description: OPEN_GUIDE },
}

export function LibraryList({ view, rows, folders, drawings, folderId, currentHash, actions, onEnterFolder }: Props) {
  const isEmpty = rows.folders.length === 0 && rows.drawings.length === 0
  const emptyKey = view === 'folder' && folderId === null ? 'top' : view

  return (
    <>
      <ul>
        {view === 'folder' && (
          <li>
            <ListRow
              className="text-muted-foreground"
              leading={
                <RowIcon className="border border-dashed border-input bg-transparent">
                  <FolderPlusIcon />
                </RowIcon>
              }
              label="새 폴더"
              onClick={() => actions.askNewFolder(folderId)}
            />
          </li>
        )}
        {rows.folders.map((folder) => (
          <FolderRow
            key={folder.id}
            folder={folder}
            folders={folders}
            description={
              view === 'search'
                ? getPathText(folders, folder.parentId)
                : formatCounts(countInside(folders, drawings, folder.id)) || '비어 있음'
            }
            actions={actions}
            onEnter={(event) => onEnterFolder(folder.id, event)}
          />
        ))}
        {rows.drawings.map((drawing) => (
          <FileRow
            key={drawing.hash}
            drawing={drawing}
            folders={folders}
            folderId={folderId}
            isCurrent={drawing.hash === currentHash}
            isPathShown={view !== 'folder'}
            actions={actions}
          />
        ))}
      </ul>
      {isEmpty && <StateMessage {...EMPTY_MESSAGE[emptyKey]} className="py-16 dense:py-12" />}
    </>
  )
}
