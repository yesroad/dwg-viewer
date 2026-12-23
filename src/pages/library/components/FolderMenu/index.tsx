import { ListRow } from '@/components/common/ListRow'
import { Sheet } from '@/components/common/Sheet'
import type { Folder } from '@/types/folder'
import type { LibraryActions } from '@/pages/library/hooks/useLibraryActions'
import { useRowMenu } from '@/pages/library/hooks/useRowMenu'
import { MoveList } from '../MoveList'
import { RowMenuButton } from '../RowMenuButton'

type Props = {
  folder: Folder
  folders: Folder[]
  actions: LibraryActions
}

export function FolderMenu({ folder, folders, actions }: Props) {
  const { isOpen, isMoving, startMoving, handleOpenChange, closeAnd } = useRowMenu()

  return (
    <Sheet
      title={isMoving ? '이동할 위치' : folder.name}
      trigger={<RowMenuButton name={`${folder.name} 폴더`} />}
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
    >
      {isMoving ? (
        <MoveList
          movingName={folder.name}
          folders={folders}
          movingFolderId={folder.id}
          currentParentId={folder.parentId}
          onSelect={(parentId) => closeAnd(() => actions.moveFolder(folder, parentId))}
        />
      ) : (
        <>
          <ListRow label="이름 바꾸기" onClick={() => closeAnd(() => actions.askRenameFolder(folder))} />
          <ListRow label="이동" onClick={startMoving} />
          <ListRow
            label="삭제"
            description="안의 폴더와 도면도 함께 삭제해요."
            onClick={() => closeAnd(() => actions.askRemoveFolder(folder))}
          />
        </>
      )}
    </Sheet>
  )
}
