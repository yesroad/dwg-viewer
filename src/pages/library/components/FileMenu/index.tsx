import { ListRow } from '@/components/common/ListRow'
import { Sheet } from '@/components/common/Sheet'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import type { LibraryActions } from '@/pages/library/hooks/useLibraryActions'
import { useRowMenu } from '@/pages/library/hooks/useRowMenu'
import { MoveList } from '../MoveList'
import { RowMenuButton } from '../RowMenuButton'

type Props = {
  drawing: Drawing
  folders: Folder[]
  actions: LibraryActions
}

export function FileMenu({ drawing, folders, actions }: Props) {
  const { isOpen, isMoving, startMoving, handleOpenChange, closeAnd } = useRowMenu()

  return (
    <Sheet
      title={isMoving ? '이동할 위치' : drawing.name}
      trigger={<RowMenuButton name={drawing.name} />}
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
    >
      {isMoving ? (
        <MoveList
          movingName={drawing.name}
          folders={folders}
          movingFolderId={null}
          currentParentId={drawing.folderId}
          onSelect={(folderId) => closeAnd(() => actions.moveDrawing(drawing, folderId))}
          onCreate={() => closeAnd(() => actions.askNewFolder(null, drawing))}
        />
      ) : (
        <>
          <ListRow label="원본 파일 저장" onClick={() => closeAnd(() => actions.saveOriginal(drawing))} />
          {actions.canShareOriginal(drawing) && (
            <ListRow label="원본 파일 공유" onClick={() => closeAnd(() => actions.shareOriginal(drawing))} />
          )}
          <ListRow label="폴더로 이동" onClick={startMoving} />
          <ListRow
            label="목록에서 삭제"
            description="원본 파일은 그대로예요."
            onClick={() => closeAnd(() => actions.askRemoveDrawing(drawing))}
          />
        </>
      )}
    </Sheet>
  )
}
