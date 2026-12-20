import { FOLDER_NAME_MAX_LENGTH } from '@/constants/limits'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'

export type MoveTarget = { folder: Folder; depth: number }

export type FolderNameProblem = 'empty' | 'tooLong' | 'duplicate'

export function sortFolders(folders: Folder[]): Folder[] {
  return folders.toSorted((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }))
}

export function getChildFolders(folders: Folder[], parentId: string | null) {
  return sortFolders(folders.filter((folder) => folder.parentId === parentId))
}

export function getFolderPath(folders: Folder[], id: string | null): Folder[] {
  const folder = folders.find((item) => item.id === id)
  return folder ? [...getFolderPath(folders, folder.parentId), folder] : []
}

export function getPathText(folders: Folder[], id: string | null): string {
  return ['도면', ...getFolderPath(folders, id).map((folder) => folder.name)].join(' › ')
}

export function getSubtreeIds(folders: Folder[], id: string): string[] {
  const children = folders.filter((folder) => folder.parentId === id)
  return [id, ...children.flatMap((child) => getSubtreeIds(folders, child.id))]
}

export function countInside(folders: Folder[], drawings: Pick<Drawing, 'folderId'>[], id: string) {
  const ids = new Set<string | null>(getSubtreeIds(folders, id))
  return {
    folderCount: ids.size - 1,
    drawingCount: drawings.filter((drawing) => ids.has(drawing.folderId)).length,
  }
}

export function canPlaceFolder(folders: Folder[], id: string, parentId: string | null) {
  if (parentId === null) return true
  return folders.some((folder) => folder.id === parentId) && !getSubtreeIds(folders, id).includes(parentId)
}

export function getMoveTargets(folders: Folder[], movingFolderId: string | null): MoveTarget[] {
  const collect = (parentId: string | null, depth: number): MoveTarget[] =>
    getChildFolders(folders, parentId).flatMap((folder) =>
      folder.id === movingFolderId ? [] : [{ folder, depth }].concat(collect(folder.id, depth + 1)),
    )

  return collect(null, 0)
}

// 맥에서 만든 이름은 자모가 풀려 있어 같은 글자인데 다른 이름으로 보이는 것 방지
export function normalizeFolderName(name: string) {
  return name.normalize('NFC').trim()
}

export function findFolderNameProblem(
  folders: Folder[],
  target: { id: string | null; name: string; parentId: string | null },
): FolderNameProblem | null {
  const name = normalizeFolderName(target.name)
  if (name === '') return 'empty'
  if (name.length > FOLDER_NAME_MAX_LENGTH) return 'tooLong'

  const isTaken = folders.some(
    (folder) => folder.parentId === target.parentId && folder.id !== target.id && folder.name === name,
  )
  return isTaken ? 'duplicate' : null
}

export function formatCounts({ folderCount, drawingCount }: ReturnType<typeof countInside>): string {
  return [folderCount > 0 && `폴더 ${folderCount}개`, drawingCount > 0 && `도면 ${drawingCount}개`]
    .filter(Boolean)
    .join(', ')
}
