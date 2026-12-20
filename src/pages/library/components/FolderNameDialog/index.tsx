import { TextField } from '@/components/common/TextField'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FOLDER_NAME_MAX_LENGTH } from '@/constants/limits'
import type { Folder } from '@/types/folder'
import { getPathText } from '@/utils/folderTree'
import { useFolderNameForm, type FolderNameTarget } from './useFolderNameForm'

type Props = {
  target: FolderNameTarget
  folders: Folder[]
  isOpen: boolean
  onClose: () => void
}

function FolderNameForm({ target, folders, onClose }: Omit<Props, 'isOpen'>) {
  const { name, problemText, isSaving, handleNameChange, handleSubmit } = useFolderNameForm(target, folders, onClose)

  return (
    <form onSubmit={handleSubmit}>
      <TextField
        label="폴더 이름"
        value={name}
        error={problemText}
        maxLength={FOLDER_NAME_MAX_LENGTH}
        autoComplete="off"
        enterKeyHint="done"
        onFocus={(event) => event.target.select()}
        onChange={(event) => handleNameChange(event.target.value)}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>취소</DialogClose>
        <Button type="submit" disabled={isSaving}>
          {target.type === 'renameFolder' ? '저장' : '만들기'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function FolderNameDialog({ target, folders, isOpen, onClose }: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent showCloseButton={false}>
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
