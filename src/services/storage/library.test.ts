// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '@/constants/storage'
import { addAnnotation, clearStorage, createDrawingInput } from '@/test/storage'
import { LIBRARY_STORES, withDb } from './db'
import { drawingService } from './drawing'
import { folderService } from './folder'
import { libraryService } from './library'
import { settingService } from './setting'

const countRecords = () => withDb((db) => Promise.all(LIBRARY_STORES.map((store) => db.count(store))))

beforeEach(clearStorage)
afterEach(() => vi.restoreAllMocks())

test('도면, 폴더, 기록을 한 트랜잭션에서 모두 지우고 설정은 남김', async () => {
  const office = await folderService.create({ name: '오피스', parentId: null })
  await drawingService.create(createDrawingInput('in-office', office.id))
  await addAnnotation('in-office')
  await settingService.update({ name: 'lengthUnit', value: 'm' })
  expect(await countRecords()).toEqual(LIBRARY_STORES.map(() => 1))

  const startTransaction = vi.spyOn(IDBDatabase.prototype, 'transaction')
  await libraryService.clear()
  expect(startTransaction).toHaveBeenCalledTimes(1)

  expect(await countRecords()).toEqual(LIBRARY_STORES.map(() => 0))
  expect(await settingService.getDetail()).toEqual({ ...DEFAULT_SETTINGS, lengthUnit: 'm' })
})
