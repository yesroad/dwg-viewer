import { afterEach, expect, test, vi } from 'vitest'
import { getFreeSpace } from './storageSpace'

afterEach(() => vi.unstubAllGlobals())

test('더 저장할 수 있는 크기는 허락받은 크기에서 쓴 만큼 뺀 값', async () => {
  vi.stubGlobal('navigator', { storage: { estimate: () => Promise.resolve({ quota: 1000, usage: 300 }) } })
  expect(await getFreeSpace()).toBe(700)
})

test('재는 기능이 없는 브라우저에서는 모름', async () => {
  vi.stubGlobal('navigator', { storage: {} })
  expect(await getFreeSpace()).toBeNull()
})
