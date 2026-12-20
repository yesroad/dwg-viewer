import type { StorageErrorReason } from '@/types/storage'

export class StorageError extends Error {
  readonly reason: StorageErrorReason

  constructor(reason: StorageErrorReason, options?: ErrorOptions) {
    super(`저장소 오류: ${reason}`, options)
    this.name = 'StorageError'
    this.reason = reason
  }
}

export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error

  const isFull = error instanceof DOMException && error.name === 'QuotaExceededError'
  return new StorageError(isFull ? 'full' : 'unavailable', { cause: error })
}
