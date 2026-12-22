// @vitest-environment node
import { zipSync } from 'fflate'
import { beforeEach, expect, test, vi } from 'vitest'
import { annotationService } from '@/services/storage/annotation'
import { withDb } from '@/services/storage/db'
import { drawingService } from '@/services/storage/drawing'
import { folderService } from '@/services/storage/folder'
import { settingService } from '@/services/storage/setting'
import { clearStorage, createDrawingInput } from '@/test/storage'
import { hashContent } from '@/utils/contentHash'
import { exportBackup } from './exportBackup'
import { importBackup, openBackup } from './importBackup'
import { readZipEntries } from './zipEntries'

vi.stubGlobal('navigator', { storage: { estimate: async () => ({ quota: 1000, usage: 400 }) } })

const readAll = () =>
  withDb(async (db) => ({
    files: await db.getAll('files'),
    contents: (await db.getAll('contents')).map((content) => new Uint8Array(content as ArrayBuffer)),
    folders: await db.getAll('folders'),
    annotations: await db.getAll('annotations'),
    settings: (await db.getAll('settings')).filter(({ name }) => name !== 'lastBackupAt'),
  }))

// 도면 속에 ZIP의 표식과 같은 바이트가 든 경우
const TRICKY = new Uint8Array([1, 0x50, 0x4b, 3, 4, 0x50, 0x4b, 7, 8, 0x50, 0x4b, 1, 2, 0x50, 0x4b, 5, 6, 9])

async function addDrawing(bytes: Uint8Array<ArrayBuffer>, folderId: string | null = null) {
  const hash = await hashContent(bytes.buffer)
  const file = new Blob([bytes])
  await drawingService.create({ ...createDrawingInput(hash, folderId), size: file.size, file })
  return hash
}

async function fillLibrary() {
  const office = await folderService.create({ name: '오피스', parentId: null })
  const floor = await folderService.create({ name: '1층', parentId: office.id })
  const hash = await addDrawing(TRICKY, floor.id)
  await drawingService.update({ hash, thumbnail: new Blob([new Uint8Array([7, 7])]) })
  await addDrawing(new Uint8Array([1, 2, 3]))
  await annotationService.save({ hash, markups: [{ id: 'm1' }], measurements: [{ id: 's1' }] })
  await settingService.update({ name: 'lengthUnit', value: 'm' })
  await settingService.update({ name: 'lastBackupAt', value: '2026-12-01T00:00:00.000Z' })
  return hash
}

beforeEach(clearStorage)

test('내보낸 백업을 빈 기기에서 가져오면 모든 자료가 같고, 두 번 가져와도 그대로', async () => {
  await fillLibrary()
  const before = await readAll()
  const file = await exportBackup()
  expect(file.name).toMatch(/^백업-\d{4}-\d{2}-\d{2}\.zip$/)

  await clearStorage()
  const opened = await openBackup(file)
  expect(opened.preview).toMatchObject({ folderCount: 2, drawingCount: 2, newFolderCount: 2, newDrawingCount: 2 })
  expect(opened.preview).toMatchObject({ neededBytes: TRICKY.length + 3 + 2, freeBytes: 600 })
  expect(await importBackup(opened, false)).toEqual({ addedFolderCount: 2, addedDrawingCount: 2, keptDrawingCount: 0 })
  expect(await readAll()).toEqual(before)
  expect((await settingService.getDetail()).lastBackupAt).toBeNull()

  const again = await openBackup(file)
  expect(again.preview).toMatchObject({ newFolderCount: 0, newDrawingCount: 0, neededBytes: 0, replacedMarkCount: 0 })
  expect(await importBackup(again, false)).toEqual({ addedFolderCount: 0, addedDrawingCount: 0, keptDrawingCount: 2 })
  expect(await readAll()).toEqual(before)
})

test('자료가 있는 기기에서는 설정과 있던 도면의 위치를 두고, 기록은 최근에 고친 쪽이나 고른 대로 둠', async () => {
  const hash = await fillLibrary()
  const file = await exportBackup()

  const prepareDevice = async () => {
    await clearStorage()
    await addDrawing(TRICKY)
    await withDb((db) =>
      db.put('annotations', {
        hash,
        markups: [],
        measurements: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }),
    )
  }

  await prepareDevice()
  const opened = await openBackup(file)
  expect(opened.preview).toMatchObject({ newDrawingCount: 1, addedMarkCount: 0, replacedMarkCount: 1 })
  await importBackup(opened, true)
  expect((await annotationService.getDetail(hash)).markups).toEqual([])

  await prepareDevice()
  await importBackup(await openBackup(file), false)
  expect((await annotationService.getDetail(hash)).markups).toEqual([{ id: 'm1' }])
  expect((await drawingService.getDetail(hash))?.folderId).toBeNull()
  expect((await settingService.getDetail()).lengthUnit).toBe('mm')
})

test('틀린 파일은 아무것도 넣지 않고 거부함', async () => {
  await fillLibrary()
  const file = await exportBackup()
  const entries = await readZipEntries(file)
  const contents = await Promise.all(
    [...(entries ?? [])].map(async ([name, blob]) => [name, new Uint8Array(await blob.arrayBuffer())] as const),
  )
  const pack = (list: typeof contents) => new File([zipSync(Object.fromEntries(list), { level: 0 })], '백업.zip')
  const withJson = (change: (text: string) => string) =>
    pack(
      contents.map(([name, bytes]) =>
        name === 'backup.json'
          ? [name, new TextEncoder().encode(change(new TextDecoder().decode(bytes)))]
          : [name, bytes],
      ),
    )
  await clearStorage()

  const rejected = [
    [new File(['도면이 아닌 글'], '메모.zip'), 'invalid'],
    [new File([file.slice(0, file.size - 30)], '잘린 백업.zip'), 'invalid'],
    [pack(contents.filter(([name]) => !name.startsWith('files/'))), 'invalid'],
    [
      pack(contents.map(([name, bytes]) => [name, name.startsWith('files/') ? bytes.map((b) => b ^ 1) : bytes])),
      'invalid',
    ],
    [withJson((text) => text.replace('"version":2', '"version":3')), 'newer'],
  ] as const
  await Promise.all(rejected.map(([broken, problem]) => expect(openBackup(broken)).rejects.toMatchObject({ problem })))
  expect(await readAll()).toEqual({ files: [], contents: [], folders: [], annotations: [], settings: [] })
})
