import { DB_VERSION } from '@/constants/storage'
import type { AnnotationRecord } from '@/types/annotation'
import type { Backup, BackupDrawing, BackupProblem, DeviceRecords } from '@/types/backup'
import type { Folder } from '@/types/folder'
import { findFolderNameProblem, normalizeFolderName } from './folderTree'

export const BACKUP_JSON = 'backup.json'
export const getContentPath = (hash: string) => `files/${hash}`
export const getThumbnailPath = (hash: string) => `thumbnails/${hash}`

type Check = (value: unknown) => boolean

const isText: Check = (value) => typeof value === 'string'
const isCount: Check = (value) => Number.isSafeInteger(value) && Number(value) >= 0
const matches =
  (pattern: RegExp): Check =>
  (value) =>
    typeof value === 'string' && pattern.test(value)
const isOneOf =
  (...values: unknown[]): Check =>
  (value) =>
    values.includes(value)
const isNullOr =
  (check: Check): Check =>
  (value) =>
    value === null || check(value)
const isListOf =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check)
const hasShape =
  (shape: Record<string, Check>): Check =>
  (value) =>
    typeof value === 'object' &&
    value !== null &&
    Object.entries(shape).every(([key, check]) => check(Object.getOwnPropertyDescriptor(value, key)?.value))

const isHash = matches(/^[0-9a-f]{64}$/)
// 앱이 적는 시각의 꼴. 글자 순서가 곧 시간 순서라 견줄 때 그대로 씀
const isTime = matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
const isObject = hasShape({})
const TIMES = { createdAt: isTime, updatedAt: isTime }

const isFolder = hasShape({
  id: isText,
  name: (value) => typeof value === 'string' && !findFolderNameProblem([], { id: null, name: value, parentId: null }),
  parentId: isNullOr(isText),
  ...TIMES,
})

const isDrawing = hasShape({
  hash: isHash,
  name: isText,
  size: isCount,
  format: isOneOf('dwg', 'dxf', 'pdf'),
  version: isNullOr(isText),
  folderId: isNullOr(isText),
  summary: isNullOr(hasShape({ entityCount: isCount, layouts: isListOf(isText), replacedFonts: isListOf(isText) })),
  openFailure: isOneOf(null, 'damaged', 'unsupported'),
  openedAt: isTime,
  ...TIMES,
})

const isAnnotation = hasShape({
  hash: isHash,
  markups: isListOf(isObject),
  measurements: isListOf(isObject),
  ...TIMES,
})

const SETTING_SHAPES = [
  { name: isOneOf('libraryTab'), value: isOneOf('folder', 'recent') },
  { name: isOneOf('lengthUnit'), value: isOneOf('mm', 'cm', 'm', 'inch') },
  {
    name: isOneOf('backgrounds'),
    value: hasShape({ model: isOneOf('dark', 'light'), layout: isOneOf('dark', 'light') }),
  },
].map((shape) => hasShape({ ...shape, ...TIMES }))

const hasBackupShape = hasShape({
  exportedAt: isTime,
  files: isListOf(isDrawing),
  folders: isListOf(isFolder),
  annotations: isListOf(isAnnotation),
  settings: isListOf((value) => SETTING_SHAPES.some((isSetting) => isSetting(value))),
})

const isUnique = (ids: string[]) => new Set(ids).size === ids.length

// 상위부터 차례로 늘어놓음. 상위가 백업에 없으면 맨 위에서 시작. 서로의 안에 든 폴더는 닿을 수 없어 빠짐
function sortFromTop(folders: Folder[]): Folder[] {
  const ids = new Set(folders.map(({ id }) => id))
  const roots = folders.filter(({ parentId }) => parentId === null || !ids.has(parentId))
  const collect = (level: Folder[]): Folder[] => {
    if (level.length === 0) return []
    const levelIds = new Set<string | null>(level.map(({ id }) => id))
    return [...level, ...collect(folders.filter(({ parentId }) => levelIds.has(parentId)))]
  }
  return collect(roots)
}

function isBackup(value: unknown): value is Backup {
  if (!hasBackupShape(value)) return false
  const { files, folders, annotations } = value as Backup
  return (
    [files, annotations].every((records) => isUnique(records.map(({ hash }) => hash))) &&
    isUnique(folders.map(({ id }) => id)) &&
    sortFromTop(folders).length === folders.length
  )
}

export function readBackupText(text: string): Backup | BackupProblem {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return 'invalid'
  }
  if (!hasShape({ version: isCount })(value)) return 'invalid'
  const { version } = value as Pick<Backup, 'version'>
  // 새 버전의 모양은 모르므로 내용을 보기 전에 버전부터 확인
  if (version > DB_VERSION) return 'newer'
  return version === DB_VERSION && isBackup(value) ? value : 'invalid'
}

// 새로 넣을 폴더와, 백업의 폴더 ID가 이 기기에서 가리키는 폴더. ID가 같거나 같은 위치에 같은 이름이면 같은 폴더
export function planFolders(incoming: Folder[], existing: Folder[]): { added: Folder[]; ids: Map<string, string> } {
  const known = [...existing]
  const added: Folder[] = []
  const ids = new Map<string, string>()
  for (const folder of sortFromTop(incoming)) {
    const name = normalizeFolderName(folder.name)
    // 상위를 먼저 처리해, 짝이 없으면 상위가 백업에 없는 폴더
    const parentId = (folder.parentId !== null && ids.get(folder.parentId)) || null
    const same =
      known.find(({ id }) => id === folder.id) ?? known.find((item) => item.parentId === parentId && item.name === name)
    ids.set(folder.id, same?.id ?? folder.id)
    if (same) continue
    const placed = { ...folder, name, parentId }
    known.push(placed)
    added.push(placed)
  }
  return { added, ids }
}

// 도면 하나의 기록을 어떻게 할지. 기기에 없으면 더하고, 백업 쪽을 나중에 고쳤으면 바꿈
export function compareAnnotation(
  incoming: AnnotationRecord,
  existing: AnnotationRecord | undefined,
): 'add' | 'replace' | 'keep' {
  if (!existing) return 'add'
  return incoming.updatedAt > existing.updatedAt ? 'replace' : 'keep'
}

export type ImportPlan = {
  folders: Folder[]
  drawings: BackupDrawing[]
  addedMarks: AnnotationRecord[]
  replacedMarks: AnnotationRecord[]
}

// 새 도면과 함께 들어가는 기록은 세지 않음. 도면이 백업에도 기기에도 없는 기록은 버림
export function planImport(backup: Backup, device: DeviceRecords): ImportPlan {
  const hashes = new Set(device.hashes)
  const records = new Map(device.annotations.map((record) => [record.hash, record]))
  const pick = (choice: 'add' | 'replace') =>
    backup.annotations.filter(
      (record) => hashes.has(record.hash) && compareAnnotation(record, records.get(record.hash)) === choice,
    )
  return {
    folders: planFolders(backup.folders, device.folders).added,
    drawings: backup.files.filter(({ hash }) => !hashes.has(hash)),
    addedMarks: pick('add'),
    replacedMarks: pick('replace'),
  }
}
