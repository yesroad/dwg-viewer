import { StorageError } from '@/services/storageError'
import type { Annotation, AnnotationChange } from '@/types/annotation'
import { withDb } from './db'

export const annotationService = {
  getDetail: (hash: string): Promise<Annotation> =>
    withDb(async (db) => {
      const stored = await db.get('annotations', hash)
      return { markups: stored?.markups ?? [], measurements: stored?.measurements ?? [] }
    }),

  save: ({ hash, markups, measurements }: AnnotationChange): Promise<void> =>
    withDb(async (db) => {
      const tx = db.transaction(['files', 'annotations'], 'readwrite')
      // 보는 사이 다른 창에서 지운 도면에 기록만 남는 것 방지
      if ((await tx.objectStore('files').getKey(hash)) === undefined) throw new StorageError('outdated')
      const annotations = tx.objectStore('annotations')
      const now = new Date().toISOString()
      const createdAt = (await annotations.get(hash))?.createdAt ?? now
      await Promise.all([annotations.put({ hash, markups, measurements, createdAt, updatedAt: now }), tx.done])
    }),
}
