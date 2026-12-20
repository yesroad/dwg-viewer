// @vitest-environment node
import { beforeEach, expect, test } from 'vitest'
import { clearStorage } from '@/test/storage'
import { withDb } from './db'
import { settingService } from './setting'

beforeEach(clearStorage)

test('저장한 적이 없으면 기본값이고, 바꾼 값은 남음', async () => {
  expect(await settingService.getDetail()).toEqual({ libraryTab: 'folder' })

  await settingService.update({ name: 'libraryTab', value: 'recent' })
  expect(await settingService.getDetail()).toEqual({ libraryTab: 'recent' })
})

test('다시 바꿔도 만든 시각은 그대로', async () => {
  await settingService.update({ name: 'libraryTab', value: 'recent' })
  const first = await withDb((db) => db.get('settings', 'libraryTab'))
  await settingService.update({ name: 'libraryTab', value: 'folder' })
  const second = await withDb((db) => db.get('settings', 'libraryTab'))

  expect(second?.createdAt).toBe(first?.createdAt)
  expect(second?.value).toBe('folder')
})
