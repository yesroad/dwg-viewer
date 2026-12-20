import 'fake-indexeddb/auto'
import { LIBRARY_STORES, withDb } from '@/services/storage/db'
import type { DrawingInput } from '@/services/storage/drawing'

const TIMES = { createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' }

export function clearStorage() {
  return withDb((db) => Promise.all([...LIBRARY_STORES, 'settings' as const].map((store) => db.clear(store))))
}

export function createDrawingInput(hash: string, folderId: string | null = null): DrawingInput {
  const file = new Blob([`${hash}의 내용`])
  return {
    hash,
    name: `${hash}.dwg`,
    size: file.size,
    format: 'dwg',
    version: 'AC1032',
    folderId,
    file,
    openFailure: null,
  }
}

export function addAnnotation(hash: string) {
  return withDb((db) => db.put('annotations', { hash, markups: [], measurements: [], ...TIMES }))
}

export function addBlockName(hash: string, block: string) {
  return withDb((db) => db.put('blockNames', { hash, block, name: '문', ...TIMES }))
}
