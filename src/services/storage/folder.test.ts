// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { addAnnotation, clearStorage, createDrawingInput } from '@/test/storage'
import { withDb } from './db'
import { drawingService } from './drawing'
import { folderService } from './folder'

beforeEach(clearStorage)
afterEach(() => vi.restoreAllMocks())

test('폴더를 만들고 이름과 위치를 바꿈', async () => {
  const office = await folderService.create({ name: ' 오피스 ', parentId: null })
  const plan = await folderService.create({ name: '평면도', parentId: null })
  expect(office.id).toMatch(/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/)
  expect(office.name).toBe('오피스')

  await folderService.update({ id: plan.id, name: '1층 평면도' })
  await folderService.update({ id: plan.id, parentId: office.id })

  const folders = await folderService.getList()
  expect(folders.find((folder) => folder.id === plan.id)).toMatchObject({ name: '1층 평면도', parentId: office.id })
})

test('폴더를 지우면 안의 폴더와 도면, 그 도면의 기록이 한 트랜잭션에서 함께 지워짐', async () => {
  const office = await folderService.create({ name: '오피스', parentId: null })
  const plan = await folderService.create({ name: '평면도', parentId: office.id })
  const cafe = await folderService.create({ name: '카페', parentId: null })
  await drawingService.create(createDrawingInput('in-office', office.id))
  await drawingService.create(createDrawingInput('in-plan', plan.id))
  await drawingService.create(createDrawingInput('in-cafe', cafe.id))
  await drawingService.create(createDrawingInput('at-top'))
  await Promise.all(['in-plan', 'in-cafe'].map((hash) => addAnnotation(hash)))

  const startTransaction = vi.spyOn(IDBDatabase.prototype, 'transaction')
  expect(await folderService.remove(office.id)).toEqual(['in-office', 'in-plan'])
  expect(startTransaction).toHaveBeenCalledTimes(1)

  expect((await folderService.getList()).map((folder) => folder.name)).toEqual(['카페'])
  expect(await withDb((db) => db.getAllKeys('files'))).toEqual(['at-top', 'in-cafe'])
  expect(await withDb((db) => db.getAllKeys('contents'))).toEqual(['at-top', 'in-cafe'])
  expect(await withDb((db) => db.getAllKeys('annotations'))).toEqual(['in-cafe'])
})

test('다른 창에서 먼저 옮겨 서로의 안에 들어가게 되면 막음', async () => {
  const office = await folderService.create({ name: '오피스', parentId: null })
  const cafe = await folderService.create({ name: '카페', parentId: null })
  await folderService.update({ id: office.id, parentId: cafe.id })

  await expect(folderService.update({ id: cafe.id, parentId: office.id })).rejects.toMatchObject({ reason: 'outdated' })
})

test('없어진 폴더 안에는 만들지 않음', async () => {
  await expect(folderService.create({ name: '평면도', parentId: 'removed' })).rejects.toMatchObject({
    reason: 'outdated',
  })
})

test('만들 때도 이름을 바꿀 때도 옮길 때도 같은 위치에 같은 이름을 두지 않음', async () => {
  const office = await folderService.create({ name: '오피스', parentId: null })
  const plan = await folderService.create({ name: '평면도', parentId: null })
  const inner = await folderService.create({ name: '평면도', parentId: office.id })

  const invalidName = { reason: 'invalidName' }
  await expect(folderService.create({ name: ' 평면도 ', parentId: null })).rejects.toMatchObject(invalidName)
  await expect(folderService.update({ id: office.id, name: '평면도' })).rejects.toMatchObject(invalidName)
  await expect(folderService.update({ id: inner.id, parentId: null })).rejects.toMatchObject(invalidName)
  await expect(folderService.update({ id: plan.id, parentId: office.id })).rejects.toMatchObject(invalidName)
  expect(await folderService.getList()).toHaveLength(3)
})
