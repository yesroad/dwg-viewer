import type { ReactNode } from 'react'
import { FolderIcon, FolderOpenIcon, FolderPlusIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import { MOVE_LIST_MAX_INDENT } from '@/constants/limits'
import type { Folder } from '@/types/folder'
import { getMoveTargets } from '@/utils/folderTree'

type Props = {
  movingName: string
  folders: Folder[]
  movingFolderId: string | null
  currentParentId: string | null
  onSelect: (folderId: string | null) => void
  onCreate?: () => void
}

type Target = { id: string | null; name: string; depth: number; icon: ReactNode }

function MoveTargetIcon({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <>
      {Array.from({ length: Math.min(depth, MOVE_LIST_MAX_INDENT) }, (_, level) => (
        <span key={level} className="w-3 shrink-0 dense:w-2" />
      ))}
      <span className="grid size-10 shrink-0 place-items-center rounded-control bg-muted text-[20px] dense:size-7 dense:text-[15px]">
        {children}
      </span>
    </>
  )
}

export function MoveList({ movingName, folders, movingFolderId, currentParentId, onSelect, onCreate }: Props) {
  const targets: Target[] = [
    { id: null, name: '맨 위(폴더 없음)', depth: 0, icon: <FolderOpenIcon /> },
    ...getMoveTargets(folders, movingFolderId).map(({ folder, depth }) => ({
      id: folder.id,
      name: folder.name,
      depth: depth + 1,
      icon: <FolderIcon />,
    })),
  ]

  return (
    <>
      <p className="truncate px-gutter pt-1 pb-1 text-xs font-semibold text-muted-foreground dense:pt-2">
        <span className="max-lg:hidden">이동할 위치: </span>
        {movingName}
      </p>
      <ul>
        {targets.map(({ id, name, depth, icon }) => {
          const leading = <MoveTargetIcon depth={depth}>{icon}</MoveTargetIcon>
          return (
            <li key={id ?? 'top'}>
              {id === currentParentId ? (
                <ListRow
                  render={<div aria-current="true" />}
                  className="cursor-default hover:bg-transparent active:bg-transparent"
                  leading={leading}
                  label={name}
                  trailing={<span className="shrink-0 text-xs text-muted-foreground">지금 위치</span>}
                />
              ) : (
                <ListRow leading={leading} label={name} title={name} onClick={() => onSelect(id)} />
              )}
            </li>
          )
        })}
        {onCreate && (
          <li>
            <ListRow
              className="text-muted-foreground"
              leading={
                <MoveTargetIcon depth={0}>
                  <FolderPlusIcon />
                </MoveTargetIcon>
              }
              label="새 폴더에 넣기"
              onClick={onCreate}
            />
          </li>
        )}
      </ul>
    </>
  )
}
