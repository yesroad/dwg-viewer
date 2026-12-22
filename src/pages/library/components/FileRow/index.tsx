import { useCallback } from 'react'
import { BlueprintIcon, CaretRightIcon, FilePdfIcon, WarningIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { ListRow } from '@/components/common/ListRow'
import { OPENABLE_FORMATS_TEXT } from '@/constants/fileFormat'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { getFolderPath } from '@/utils/folderTree'
import { formatDate, formatFileSize } from '@/utils/format'
import { toDrawingLink } from '@/pages/library/address'
import type { LibraryActions } from '@/pages/library/useLibraryActions'
import { FileMenu } from '../FileMenu'
import { PathText } from '../PathText'
import { RowIcon } from '../RowIcon'

type Props = {
  drawing: Drawing
  folders: Folder[]
  folderId: string | null
  isCurrent: boolean
  isPathShown: boolean
  actions: LibraryActions
}

const FAILURE_TEXT = { damaged: '손상된 파일이에요', unsupported: `${OPENABLE_FORMATS_TEXT} 형식이 아니에요` } as const

function Thumbnail({ image }: { image: Blob }) {
  const showImage = useCallback(
    (element: HTMLImageElement) => {
      const url = URL.createObjectURL(image)
      element.src = url
      return () => URL.revokeObjectURL(url)
    },
    [image],
  )

  return <img ref={showImage} alt="" className="size-full object-cover" />
}

export function FileRow({ drawing, folders, folderId, isCurrent, isPathShown, actions }: Props) {
  const { hash, name, size, format, thumbnail, openFailure, openedAt } = drawing
  const FormatIcon = format === 'pdf' ? FilePdfIcon : BlueprintIcon
  const path = isPathShown ? getFolderPath(folders, drawing.folderId).map((folder) => folder.name) : []

  if (openFailure) {
    return (
      <li>
        <ListRow
          leading={
            <RowIcon className="bg-destructive/10 text-destructive">
              <WarningIcon />
            </RowIcon>
          }
          label={name}
          title={name}
          description={FAILURE_TEXT[openFailure]}
          trailing={<CaretRightIcon className="shrink-0 text-[18px] text-muted-foreground dense:hidden" />}
          onClick={() => actions.showOpenFailure(drawing)}
        />
      </li>
    )
  }

  return (
    <li className="group relative flex items-center">
      <ListRow
        render={<Link {...toDrawingLink(hash, folderId)} />}
        aria-current={isCurrent ? 'page' : undefined}
        className="min-w-0 flex-1 aria-[current=page]:bg-muted"
        leading={
          <RowIcon className="bg-canvas text-white/60">
            {thumbnail ? <Thumbnail image={thumbnail} /> : <FormatIcon />}
          </RowIcon>
        }
        label={name}
        title={name}
        description={
          path.length > 0 ? (
            <PathText names={path} />
          ) : (
            <span className="tabular-nums">
              {formatFileSize(size)}, {formatDate(openedAt)}
            </span>
          )
        }
        onClick={() => actions.markOpened(drawing)}
      />
      <FileMenu drawing={drawing} folders={folders} actions={actions} />
    </li>
  )
}
