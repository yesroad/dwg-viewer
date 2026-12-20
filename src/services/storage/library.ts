import { LIBRARY_STORES, withDb } from './db'

export const libraryService = {
  // 도면, 폴더, 마크업과 측정을 모두 지움. 설정은 남김
  clear: (): Promise<void> =>
    withDb(async (db) => {
      const tx = db.transaction(LIBRARY_STORES, 'readwrite')
      await Promise.all([...LIBRARY_STORES.map((name) => tx.objectStore(name).clear()), tx.done])
    }),
}
