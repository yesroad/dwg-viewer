import type { MouseEvent, Ref } from 'react'
import { CaretLeftIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import type { Folder } from '@/types/folder'
import { getPathText } from '@/utils/folderTree'

type Props = {
  folder: Folder
  folders: Folder[]
  upButtonRef: Ref<HTMLButtonElement>
  onUp: (event: MouseEvent) => void
}

export function FolderPath({ folder, folders, upButtonRef, onUp }: Props) {
  const parents = getPathText(folders, folder.parentId)

  return (
    <div className="flex min-h-row items-center gap-1 border-b py-2 pr-gutter pl-2 dense:py-1">
      <Button ref={upButtonRef} variant="ghost" size="icon" aria-label="상위 폴더" onClick={onUp}>
        <CaretLeftIcon />
      </Button>
      <p className="min-w-0 flex-1">
        <span className="block truncate text-xs text-muted-foreground" title={parents}>
          {parents}
        </span>
        <span className="block truncate font-semibold" title={folder.name}>
          {folder.name}
        </span>
      </p>
    </div>
  )
}
