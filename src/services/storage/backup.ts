import { DB_VERSION } from '@/constants/storage'
import { StorageError } from '@/services/storageError'
import type { AnnotationRecord } from '@/types/annotation'
import type { Backup, BackupDrawing, DeviceRecords } from '@/types/backup'
import { compareAnnotation, planFolders } from '@/utils/backupFormat'
import { withDb, type StoredDrawing } from './db'

function withoutThumbnail(drawing: StoredDrawing): BackupDrawing {
  const { hash, name, size, format, version, folderId, summary, openFailure, openedAt, createdAt, updatedAt } = drawing
  return { hash, name, size, format, version, folderId, summary, openFailure, openedAt, createdAt, updatedAt }
}

export const backupService = {
  // 원본 파일과 썸네일을 뺀 모든 기록
  getBackup: (): Promise<Backup> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'folders', 'annotations', 'settings'])
      const [drawings, folders, annotations, settings] = await Promise.all([
        tx.objectStore('files').getAll(),
        tx.objectStore('folders').getAll(),
        tx.objectStore('annotations').getAll(),
        tx.objectStore('settings').getAll(),
      ])
      return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        files: drawings.map(withoutThumbnail),
        folders,
        annotations,
        settings: settings.filter(({ name }) => name !== 'lastBackupAt'),
      }
    }),

  getContent: (hash: string): Promise<{ content: ArrayBuffer; thumbnail: ArrayBuffer | null }> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'contents'])
      const [drawing, content] = await Promise.all([
        tx.objectStore('files').get(hash),
        tx.objectStore('contents').get(hash),
      ])
      if (!drawing || !content) throw new StorageError('outdated')
      const { thumbnail } = drawing
      return {
        content: await new Blob([content]).arrayBuffer(),
        thumbnail: thumbnail && (await new Blob([thumbnail]).arrayBuffer()),
      }
    }),

  getDevice: (): Promise<DeviceRecords> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'folders', 'annotations'])
      const [hashes, folders, annotations] = await Promise.all([
        tx.objectStore('files').getAllKeys(),
        tx.objectStore('folders').getAll(),
        tx.objectStore('annotations').getAll(),
      ])
      return { hashes, folders, annotations }
    }),

  // 미리 보는 사이 다른 창에서 바뀌었을 수 있어 저장하는 트랜잭션 안에서 다시 견줌. 설정은 도면과 폴더가 없는 기기에만
  addFolders: ({
    folders: incoming,
    settings,
  }: Backup): Promise<{ addedFolderCount: number; ids: Map<string, string> }> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'folders', 'settings'], 'readwrite')
      const folders = tx.objectStore('folders')
      const [drawingCount, existing] = await Promise.all([tx.objectStore('files').count(), folders.getAll()])
      const { added, ids } = planFolders(incoming, existing)
      const isEmpty = drawingCount === 0 && existing.length === 0
      await Promise.all([
        ...added.map((folder) => folders.add(folder)),
        ...(isEmpty ? settings.map((setting) => tx.objectStore('settings').put(setting)) : []),
        tx.done,
      ])
      return { addedFolderCount: added.length, ids }
    }),

  hasDrawing: (hash: string): Promise<boolean> => withDb(async (db) => (await db.getKey('files', hash)) !== undefined),

  // 이미 있으면 그대로 두고 false. 넣는 사이 다른 창에서 폴더를 지웠으면 맨 위에 둠
  addDrawing: (drawing: StoredDrawing, content: ArrayBuffer): Promise<boolean> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'contents', 'folders'], 'readwrite')
      const files = tx.objectStore('files')
      if ((await files.getKey(drawing.hash)) !== undefined) return false
      const { folderId } = drawing
      const folder = folderId === null ? undefined : await tx.objectStore('folders').getKey(folderId)
      await Promise.all([
        files.add({ ...drawing, folderId: folder ?? null }),
        tx.objectStore('contents').add(content, drawing.hash),
        tx.done,
      ])
      return true
    }),

  mergeAnnotations: (incoming: AnnotationRecord[], keepsDeviceMarks: boolean): Promise<void> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'annotations'], 'readwrite')
      const annotations = tx.objectStore('annotations')
      const hashes = new Set(await tx.objectStore('files').getAllKeys())
      const existing = new Map((await annotations.getAll()).map((record) => [record.hash, record]))
      const chosen = incoming.filter((record) => {
        const choice = hashes.has(record.hash) ? compareAnnotation(record, existing.get(record.hash)) : 'keep'
        return choice === 'add' || (choice === 'replace' && !keepsDeviceMarks)
      })
      await Promise.all([...chosen.map((record) => annotations.put(record)), tx.done])
    }),
}
