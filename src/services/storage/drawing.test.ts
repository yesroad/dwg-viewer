// @vitest-environment node
import { beforeEach, expect, test } from 'vitest'
import { addAnnotation, clearStorage, createDrawingInput } from '@/test/storage'
import { withDb } from './db'
import { drawingService } from './drawing'

beforeEach(clearStorage)

test('저장한 도면을 원본 그대로 다시 읽음', async () => {
  await drawingService.create(createDrawingInput('a'))

  const drawing = await drawingService.getDetail('a')
  expect(drawing).toMatchObject({ hash: 'a', name: 'a.dwg', format: 'dwg', version: 'AC1032', folderId: null })
  expect(drawing?.file).toBeInstanceOf(Blob)
  expect(await drawing?.file.text()).toBe('a의 내용')
})

test('썸네일을 뺀 기록은 그대로 JSON이 됨', async () => {
  await drawingService.create(createDrawingInput('a'))
  const record = { ...(await withDb((db) => db.get('files', 'a'))), thumbnail: null }

  expect(JSON.parse(JSON.stringify(record))).toEqual(record)
  expect(record.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/)
})

test('파일과 썸네일은 바이트로 보관하고, 다른 값을 바꿔도 그대로 읽음', async () => {
  await drawingService.create(createDrawingInput('a'))
  await drawingService.update({ hash: 'a', thumbnail: new Blob(['그림']) })
  await drawingService.update({ hash: 'a', openedAt: '2026-12-01T00:00:00.000Z' })

  const stored = await withDb((db) => Promise.all([db.get('contents', 'a'), db.get('files', 'a')]))
  expect(stored).toEqual([expect.any(ArrayBuffer), expect.objectContaining({ thumbnail: expect.any(ArrayBuffer) })])
  const drawing = await drawingService.getDetail('a')
  expect(await drawing?.file.text()).toBe('a의 내용')
  expect(await drawing?.thumbnail?.text()).toBe('그림')
})

test('내용이 같은 파일을 다시 넣어도 기록이 늘지 않고 있던 위치도 그대로', async () => {
  const first = await drawingService.create(createDrawingInput('a'))
  const second = await drawingService.create({ ...createDrawingInput('a'), name: '사본.dwg' })

  expect(second).toMatchObject({ name: first.name, createdAt: first.createdAt })
  expect(await drawingService.getList()).toHaveLength(1)
})

test('목록은 최근에 연 순서', async () => {
  await drawingService.create(createDrawingInput('a'))
  await drawingService.create(createDrawingInput('b'))
  await drawingService.update({ hash: 'b', openedAt: '2026-12-01T00:00:00.000Z' })
  await drawingService.update({ hash: 'a', openedAt: '2026-12-02T00:00:00.000Z' })

  expect((await drawingService.getList()).map((drawing) => drawing.hash)).toEqual(['a', 'b'])
})

test('도면을 지우면 파일의 내용과 마크업도 지워지고 다른 도면의 것은 남음', async () => {
  await Promise.all(['a', 'ab'].map((hash) => drawingService.create(createDrawingInput(hash))))
  await Promise.all(['a', 'ab'].map((hash) => addAnnotation(hash)))

  await drawingService.remove('a')

  expect(await drawingService.getDetail('a')).toBeNull()
  expect(await withDb((db) => db.getAllKeys('files'))).toEqual(['ab'])
  expect(await withDb((db) => db.getAllKeys('contents'))).toEqual(['ab'])
  expect(await withDb((db) => db.getAllKeys('annotations'))).toEqual(['ab'])
})

test('없어진 폴더에는 넣지 않음', async () => {
  await expect(drawingService.create(createDrawingInput('a', 'removed'))).rejects.toMatchObject({ reason: 'outdated' })
  expect(await drawingService.getList()).toEqual([])
})

test('없어진 도면이나 없어진 폴더로는 바꾸지 않음', async () => {
  await expect(drawingService.update({ hash: 'a', folderId: null })).rejects.toMatchObject({ reason: 'outdated' })

  await drawingService.create(createDrawingInput('a'))
  await expect(drawingService.update({ hash: 'a', folderId: 'removed' })).rejects.toMatchObject({ reason: 'outdated' })
  expect((await drawingService.getDetail('a'))?.folderId).toBeNull()
})
