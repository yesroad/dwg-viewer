import { TextField } from '@/components/common/TextField'
import { Button } from '@/components/ui/button'
import { DialogClose, DialogFooter } from '@/components/ui/dialog'
import { FOLDER_NAME_MAX_LENGTH } from '@/constants/limits'
import type { Folder } from '@/types/folder'
import { useFolderNameForm, type FolderNameTarget } from './useFolderNameForm'

type Props = {
  target: FolderNameTarget
  folders: Folder[]
  onClose: () => void
}

export function FolderNameForm({ target, folders, onClose }: Props) {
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
