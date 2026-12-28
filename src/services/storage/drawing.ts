import { StorageError } from '@/services/storageError'
import type { Drawing, DrawingDetail } from '@/types/drawing'
import { deleteDrawings, LIBRARY_STORES, withDb, type StoredDrawing } from './db'

type FolderReader = { getKey: (id: string) => Promise<string | undefined> }

export type DrawingInput = Pick<
  DrawingDetail,
  'hash' | 'name' | 'size' | 'format' | 'version' | 'folderId' | 'file' | 'openFailure'
>

export type DrawingChanges = Pick<Drawing, 'hash'> &
  Partial<Pick<Drawing, 'folderId' | 'thumbnail' | 'summary' | 'openFailure' | 'openedAt'>>

function toDrawing(stored: StoredDrawing): Drawing {
  return { ...stored, thumbnail: stored.thumbnail && new Blob([stored.thumbnail], { type: 'image/png' }) }
}

async function hasFolder(folders: FolderReader, id: string | null): Promise<boolean> {
  return id === null || (await folders.getKey(id)) !== undefined
}

export const drawingService = {
  getList: (): Promise<Drawing[]> =>
    withDb(async (db) => {
      const drawings = await db.getAll('files')
      return drawings.toSorted((a, b) => b.openedAt.localeCompare(a.openedAt)).map(toDrawing)
    }),

  // 읽어 둔 원본(knownFile)을 넘기면 내용은 다시 읽지 않음
  getDetail: (hash: string, knownFile?: Blob): Promise<DrawingDetail | null> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'contents'])
      const [drawing, content] = await Promise.all([
        tx.objectStore('files').get(hash),
        knownFile ?? tx.objectStore('contents').get(hash),
      ])
      return drawing && content ? { ...toDrawing(drawing), file: knownFile ?? new Blob([content]) } : null
    }),

  // 내용이 같은 도면이 이미 있으면 새로 만들지 않고 있던 것을 돌려줌
  create: ({ file, ...input }: DrawingInput): Promise<DrawingDetail> =>
    withDb(async (db) => {
      const content = await file.arrayBuffer()
      const tx = db.transaction(['files', 'contents', 'folders'], 'readwrite')
      const files = tx.objectStore('files')
      const existing = await files.get(input.hash)
      if (existing) return { ...toDrawing(existing), file }
      if (!(await hasFolder(tx.objectStore('folders'), input.folderId))) throw new StorageError('outdated')

      const now = new Date().toISOString()
      const drawing = { ...input, thumbnail: null, summary: null, openedAt: now, createdAt: now, updatedAt: now }
      await Promise.all([files.add(drawing), tx.objectStore('contents').add(content, input.hash), tx.done])
      return { ...drawing, file }
    }),

  update: ({ thumbnail, ...changes }: DrawingChanges): Promise<Drawing> =>
    withDb(async (db) => {
      // 트랜잭션 안에서 저장소가 아닌 것을 기다리면 트랜잭션이 끝나 버리기 때문에 먼저 바꿔 둠
      const image = thumbnail && (await thumbnail.arrayBuffer())
      const tx = db.transaction(['files', 'folders'], 'readwrite')
      const files = tx.objectStore('files')
      const drawing = await files.get(changes.hash)
      if (!drawing) throw new StorageError('outdated')

      const changed = {
        ...drawing,
        ...changes,
        thumbnail: image === undefined ? drawing.thumbnail : image,
        updatedAt: new Date().toISOString(),
      }
      if (!(await hasFolder(tx.objectStore('folders'), changed.folderId))) throw new StorageError('outdated')

      await Promise.all([files.put(changed), tx.done])
      return toDrawing(changed)
    }),

  remove: (hash: string): Promise<void> =>
    withDb(async (db) => {
      const tx = db.transaction(LIBRARY_STORES, 'readwrite')
      await Promise.all([...deleteDrawings(tx, [hash]), tx.done])
    }),
}
