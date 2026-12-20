import { StorageError } from '@/services/storageError'
import type { Drawing } from '@/types/drawing'
import { deleteDrawings, LIBRARY_STORES, withDb } from './db'

export type DrawingInput = Pick<
  Drawing,
  'hash' | 'name' | 'size' | 'format' | 'version' | 'folderId' | 'file' | 'openFailure'
>

export type DrawingChanges = Pick<Drawing, 'hash'> &
  Partial<Pick<Drawing, 'folderId' | 'thumbnail' | 'summary' | 'openFailure' | 'openedAt'>>

export const drawingService = {
  getList: (): Promise<Drawing[]> =>
    withDb(async (db) => {
      const drawings = await db.getAll('files')
      return drawings.toSorted((a, b) => b.openedAt.localeCompare(a.openedAt))
    }),

  getDetail: (hash: string): Promise<Drawing | null> => withDb(async (db) => (await db.get('files', hash)) ?? null),

  // 내용이 같은 도면이 이미 있으면 새로 만들지 않고 있던 것을 돌려줌
  create: (input: DrawingInput): Promise<Drawing> =>
    withDb(async (db) => {
      const tx = db.transaction('files', 'readwrite')
      const existing = await tx.store.get(input.hash)
      if (existing) return existing

      const now = new Date().toISOString()
      const drawing = { ...input, thumbnail: null, summary: null, openedAt: now, createdAt: now, updatedAt: now }
      await Promise.all([tx.store.add(drawing), tx.done])
      return drawing
    }),

  update: (changes: DrawingChanges): Promise<Drawing> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'folders'], 'readwrite')
      const files = tx.objectStore('files')
      const drawing = await files.get(changes.hash)
      if (!drawing) throw new StorageError('outdated')

      const changed = { ...drawing, ...changes, updatedAt: new Date().toISOString() }
      if (changed.folderId !== null && !(await tx.objectStore('folders').getKey(changed.folderId))) {
        throw new StorageError('outdated')
      }
      await Promise.all([files.put(changed), tx.done])
      return changed
    }),

  remove: (hash: string): Promise<void> =>
    withDb(async (db) => {
      const tx = db.transaction(LIBRARY_STORES, 'readwrite')
      await Promise.all([...deleteDrawings(tx, [hash]), tx.done])
    }),
}
