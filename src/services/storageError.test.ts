import { expect, test } from 'vitest'
import { StorageError, toStorageError } from './storageError'

test('공간 부족과 그 밖의 오류를 나누고, 이미 바꾼 오류는 그대로 둠', () => {
  expect(toStorageError(new DOMException('가득 참', 'QuotaExceededError')).reason).toBe('full')
  expect(toStorageError(new DOMException('막힘', 'InvalidStateError')).reason).toBe('unavailable')

  const error = new StorageError('outdated')
  expect(toStorageError(error)).toBe(error)
})
