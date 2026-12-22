// @vitest-environment node
import { beforeEach, expect, test } from 'vitest'
import { StorageError } from '@/services/storageError'
import { clearStorage, createDrawingInput } from '@/test/storage'
import { annotationService } from './annotation'
import { withDb } from './db'
import { drawingService } from './drawing'

beforeEach(clearStorage)

const MARKUP = { id: 'm1', type: 'rect', style: {}, geometry: {} }

test('남긴 것이 없는 도면은 빈 기록을 돌려줌', async () => {
  await drawingService.create(createDrawingInput('a'))

  expect(await annotationService.getDetail('a')).toEqual({ markups: [], measurements: [] })
})

test('저장한 마크업과 측정을 그대로 다시 읽음', async () => {
  await drawingService.create(createDrawingInput('a'))
  await annotationService.save({ hash: 'a', markups: [MARKUP], measurements: [{ id: 'd1' }] })

  expect(await annotationService.getDetail('a')).toEqual({ markups: [MARKUP], measurements: [{ id: 'd1' }] })
})

test('다시 저장해도 만든 시각은 그대로이고 고친 시각만 바뀜', async () => {
  await drawingService.create(createDrawingInput('a'))
  await annotationService.save({ hash: 'a', markups: [MARKUP], measurements: [] })
  const first = await withDb((db) => db.get('annotations', 'a'))
  await new Promise((resolve) => setTimeout(resolve, 5))
  await annotationService.save({ hash: 'a', markups: [], measurements: [] })
  const second = await withDb((db) => db.get('annotations', 'a'))

  expect(second?.createdAt).toBe(first?.createdAt)
  expect(second?.updatedAt).not.toBe(first?.updatedAt)
  expect(second?.markups).toEqual([])
})

test('목록에 없는 도면에는 저장하지 않음', async () => {
  await expect(annotationService.save({ hash: 'a', markups: [MARKUP], measurements: [] })).rejects.toEqual(
    new StorageError('outdated'),
  )
  expect(await withDb((db) => db.get('annotations', 'a'))).toBeUndefined()
})

test('도면을 지우면 기록도 함께 지워짐', async () => {
  await drawingService.create(createDrawingInput('a'))
  await annotationService.save({ hash: 'a', markups: [MARKUP], measurements: [] })
  await drawingService.remove('a')

  expect(await withDb((db) => db.get('annotations', 'a'))).toBeUndefined()
})
