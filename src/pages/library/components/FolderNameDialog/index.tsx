import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Folder } from '@/types/folder'
import { getPathText } from '@/utils/folderTree'
import { FolderNameForm } from './components/FolderNameForm'
import type { FolderNameTarget } from './components/FolderNameForm/useFolderNameForm'

type Props = {
  target: FolderNameTarget
  folders: Folder[]
  isOpen: boolean
  onClose: () => void
}

export function FolderNameDialog({ target, folders, isOpen, onClose }: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      {/* 휴대폰에서 위쪽에 두는 것은 한가운데에 두면 화면 키보드가 버튼과 오류 문구를 가리기 때문 */}
      <DialogContent
        showCloseButton={false}
        className="max-lg:top-[calc(env(safe-area-inset-top)+1rem)] max-lg:translate-y-0"
      >
        <DialogHeader className="mb-4">
          <DialogTitle>{target.type === 'renameFolder' ? '폴더 이름 바꾸기' : '새 폴더'}</DialogTitle>
          {target.type === 'newFolder' && (
            <DialogDescription className="mt-1 text-sm">
              위치: {getPathText(folders, target.parentId)}
              {target.drawingToMove && <span className="block">만든 뒤 도면을 이 폴더로 옮겨요.</span>}
            </DialogDescription>
          )}
        </DialogHeader>
        <FolderNameForm target={target} folders={folders} onClose={onClose} />
      </DialogContent>
    </Dialog>
  )
}
