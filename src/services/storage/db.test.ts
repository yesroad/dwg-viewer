// @vitest-environment node
import { openDB } from 'idb'
import { expect, test } from 'vitest'
import { DB_NAME } from '@/constants/storage'
import { createDrawingInput } from '@/test/storage'
import { drawingService } from './drawing'

test('구조 버전 1로 저장한 도면을 새 구조로 옮겨 그대로 읽음', async () => {
  const old = await openDB(DB_NAME, 1, {
    upgrade: (db) => {
      db.createObjectStore('files', { keyPath: 'hash' }).createIndex('folderId', 'folderId')
      db.createObjectStore('folders', { keyPath: 'id' })
      db.createObjectStore('annotations', { keyPath: 'hash' })
      db.createObjectStore('settings', { keyPath: 'name' })
    },
  })
  const openedAt = '2026-12-01T00:00:00.000Z'
  await old.put('files', { ...createDrawingInput('a'), thumbnail: new Blob(['그림']), openedAt })
  old.close()

  const [listed] = await drawingService.getList()
  expect(listed).not.toHaveProperty('file')
  expect(await listed.thumbnail?.text()).toBe('그림')
  const drawing = await drawingService.getDetail('a')
  expect(drawing).toMatchObject({ name: 'a.dwg', openedAt })
  expect(await drawing?.file.text()).toBe('a의 내용')
})
