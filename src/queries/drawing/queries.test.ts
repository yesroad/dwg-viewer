// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createQueryClient } from '@/queries/queryClient'
import { drawingService } from '@/services/storage/drawing'
import { clearStorage, createDrawingInput } from '@/test/storage'
import { drawingQueries } from './queries'

beforeEach(async () => {
  await clearStorage()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-01T00:00:00Z') })
})
afterEach(() => vi.useRealTimers())

test('다시 읽어도 바뀌지 않은 도면은 같은 객체이고 바뀐 도면만 새 객체', async () => {
  const client = createQueryClient()
  await drawingService.create(createDrawingInput('a'))
  await drawingService.create(createDrawingInput('b'))
  const before = await client.fetchQuery(drawingQueries.getList())

  vi.setSystemTime(new Date('2026-12-02T00:00:00Z'))
  await drawingService.update({ hash: 'a', openFailure: 'damaged' })
  const after = await client.fetchQuery({ ...drawingQueries.getList(), staleTime: 0 })

  const find = (drawings: typeof before, hash: string) => drawings.find((drawing) => drawing.hash === hash)
  expect(find(after, 'b')).toBe(find(before, 'b'))
  expect(find(after, 'a')).toMatchObject({ openFailure: 'damaged' })
})

test('보고 있는 도면을 다시 읽을 때 원본 파일은 읽어 둔 것을 그대로 씀', async () => {
  const client = createQueryClient()
  await drawingService.create(createDrawingInput('a'))
  const before = await client.fetchQuery(drawingQueries.getDetail('a'))

  await drawingService.update({ hash: 'a', openFailure: 'damaged' })
  const after = await client.fetchQuery({ ...drawingQueries.getDetail('a'), staleTime: 0 })

  expect(after).toMatchObject({ openFailure: 'damaged' })
  expect(after?.file).toBe(before?.file)
})
