import { StorageError } from '@/services/storageError'
import type { Folder } from '@/types/folder'
import { canPlaceFolder, findFolderNameProblem, getSubtreeIds, normalizeFolderName } from '@/utils/folderTree'
import { deleteDrawings, LIBRARY_STORES, withDb } from './db'

export type FolderInput = Pick<Folder, 'name' | 'parentId'>

export type FolderChanges = Pick<Folder, 'id'> & Partial<FolderInput>

// 화면의 목록이 오래됐을 수 있어 저장하는 트랜잭션 안에서 다시 확인. 폴더가 서로의 안에 들어가면 둘 다 목록에서 사라짐
function assertPlaceable(folders: Folder[], folder: Folder) {
  if (!canPlaceFolder(folders, folder.id, folder.parentId)) throw new StorageError('outdated')
  if (findFolderNameProblem(folders, folder)) throw new StorageError('invalidName')
}

export const folderService = {
  getList: (): Promise<Folder[]> => withDb((db) => db.getAll('folders')),

  create: ({ name, parentId }: FolderInput): Promise<Folder> =>
    withDb(async (db) => {
      const tx = db.transaction('folders', 'readwrite')
      const now = new Date().toISOString()
      const folder = {
        id: crypto.randomUUID(),
        name: normalizeFolderName(name),
        parentId,
        createdAt: now,
        updatedAt: now,
      }
      assertPlaceable(await tx.store.getAll(), folder)
      await Promise.all([tx.store.add(folder), tx.done])
      return folder
    }),

  update: (changes: FolderChanges): Promise<Folder> =>
    withDb(async (db) => {
      const tx = db.transaction('folders', 'readwrite')
      const folders = await tx.store.getAll()
      const folder = folders.find((item) => item.id === changes.id)
      if (!folder) throw new StorageError('outdated')

      const merged = { ...folder, ...changes }
      const changed = { ...merged, name: normalizeFolderName(merged.name), updatedAt: new Date().toISOString() }
      assertPlaceable(folders, changed)
      await Promise.all([tx.store.put(changed), tx.done])
      return changed
    }),

  // 안에 있던 도면까지 지우고, 지운 도면의 해시를 돌려줌
  remove: (id: string): Promise<string[]> =>
    withDb(async (db) => {
      const tx = db.transaction(LIBRARY_STORES, 'readwrite')
      const folders = tx.objectStore('folders')
      const folderIds = getSubtreeIds(await folders.getAll(), id)
      const drawingsByFolder = tx.objectStore('files').index('folderId')
      const hashes = (await Promise.all(folderIds.map((folderId) => drawingsByFolder.getAllKeys(folderId)))).flat()
      await Promise.all([
        ...folderIds.map((folderId) => folders.delete(folderId)),
        ...deleteDrawings(tx, hashes),
        tx.done,
      ])
      return hashes
    }),
}
