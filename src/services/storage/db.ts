import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb'
import { DB_NAME, DB_VERSION } from '@/constants/storage'
import { toStorageError } from '@/services/storageError'
import type { Annotation } from '@/types/annotation'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import type { SettingChange } from '@/types/setting'

type Timestamps = { createdAt: string; updatedAt: string }

// 파일과 그림은 Blob이 아니라 바이트로 보관. 아이폰은 저장소에서 꺼낸 Blob을 다시 저장하면 읽지 못하고, 개인정보 보호 탭에서는 저장하지도 못하기 때문.
// 구조 버전 1에서 옮겨 온 것만 Blob
type Bytes = ArrayBuffer | Blob

export type StoredDrawing = Omit<Drawing, 'thumbnail'> & { thumbnail: Bytes | null }

interface AppDbSchema extends DBSchema {
  files: { key: string; value: StoredDrawing; indexes: { folderId: string } }
  // 목록을 읽거나 도면의 이름, 폴더를 바꿀 때 건드리지 않게 파일의 내용만 따로 둔 저장소. 키는 도면의 해시
  contents: { key: string; value: Bytes }
  folders: { key: string; value: Folder }
  annotations: { key: string; value: Timestamps & { hash: string } & Annotation }
  settings: { key: string; value: Timestamps & SettingChange }
}

type AppDb = IDBPDatabase<AppDbSchema>

export const LIBRARY_STORES = ['files', 'contents', 'folders', 'annotations'] as const

type LibraryTransaction = IDBPTransaction<AppDbSchema, typeof LIBRARY_STORES, 'readwrite'>

let connection: Promise<AppDb> | null = null

function connect(): Promise<AppDb> {
  const opening = openDB<AppDbSchema>(DB_NAME, DB_VERSION, {
    upgrade: async (db, oldVersion, _newVersion, tx) => {
      if (oldVersion < 1) {
        db.createObjectStore('files', { keyPath: 'hash' }).createIndex('folderId', 'folderId')
        db.createObjectStore('folders', { keyPath: 'id' })
        db.createObjectStore('annotations', { keyPath: 'hash' })
        db.createObjectStore('settings', { keyPath: 'name' })
      }
      const contents = db.createObjectStore('contents')
      const files = tx.objectStore('files')
      const drawings: (StoredDrawing & { file?: Blob })[] = await files.getAll()
      for (const { file, ...drawing } of drawings) {
        if (!file) continue
        void contents.put(file, drawing.hash)
        void files.put(drawing)
      }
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
  return hashes.flatMap((hash) => [
    tx.objectStore('files').delete(hash),
    tx.objectStore('contents').delete(hash),
    tx.objectStore('annotations').delete(hash),
  ])
}
