import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb'
import { DB_NAME, DB_VERSION } from '@/constants/storage'
import { toStorageError } from '@/services/storageError'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import type { SettingChange } from '@/types/setting'

type Timestamps = { createdAt: string; updatedAt: string }

interface AppDbSchema extends DBSchema {
  files: { key: string; value: Drawing; indexes: { folderId: string } }
  folders: { key: string; value: Folder }
  annotations: { key: string; value: Timestamps & { hash: string; markups: unknown; measurements: unknown } }
  settings: { key: string; value: Timestamps & SettingChange }
}

type AppDb = IDBPDatabase<AppDbSchema>

export const LIBRARY_STORES = ['files', 'folders', 'annotations'] as const

type LibraryTransaction = IDBPTransaction<AppDbSchema, typeof LIBRARY_STORES, 'readwrite'>

let connection: Promise<AppDb> | null = null

function connect(): Promise<AppDb> {
  const opening = openDB<AppDbSchema>(DB_NAME, DB_VERSION, {
    upgrade: (db) => {
      db.createObjectStore('files', { keyPath: 'hash' }).createIndex('folderId', 'folderId')
      db.createObjectStore('folders', { keyPath: 'id' })
      db.createObjectStore('annotations', { keyPath: 'hash' })
      db.createObjectStore('settings', { keyPath: 'name' })
    },
    // 다른 창이 새 구조로 올릴 때 이 창의 연결이 막지 않게 하는 처리
    blocking: () => {
      connection = null
      void opening.then((db) => db.close())
    },
    terminated: () => {
      connection = null
    },
  })
  opening.catch(() => {
    connection = null
  })

  return opening
}

export async function withDb<T>(work: (db: AppDb) => Promise<T>): Promise<T> {
  try {
    connection ??= connect()
    return await work(await connection)
  } catch (error) {
    throw toStorageError(error)
  }
}

export function deleteDrawings(tx: LibraryTransaction, hashes: string[]): Promise<void>[] {
  return hashes.flatMap((hash) => [tx.objectStore('files').delete(hash), tx.objectStore('annotations').delete(hash)])
}
