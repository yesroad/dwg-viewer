import { expect, test } from 'vitest'
import { DB_VERSION } from '@/constants/storage'
import type { Backup } from '@/types/backup'
import type { Folder } from '@/types/folder'
import { planFolders, planImport, readBackupText } from './backupFormat'

const TIMES = { createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' }
const LATER = '2026-12-05T00:00:00.000Z'
const A = 'a'.repeat(64)
const B = 'b'.repeat(64)

const makeFolder = (id: string, name: string, parentId: string | null = null): Folder => ({
  id,
  name,
  parentId,
  ...TIMES,
})
const makeDrawing = (hash: string, folderId: string | null = null): Backup['files'][number] => ({
  hash,
  name: '평면도.dwg',
  size: 10,
  format: 'dwg',
  version: 'AC1032',
  folderId,
  summary: { entityCount: 3, layouts: ['Layout1'], replacedFonts: [] },
  openFailure: null,
  openedAt: TIMES.createdAt,
  ...TIMES,
})
const makeMarks = (hash: string, updatedAt = TIMES.updatedAt) => ({
  hash,
  markups: [{ id: 'm1' }],
  measurements: [],
  createdAt: TIMES.createdAt,
  updatedAt,
})
const makeBackup = (records: Partial<Backup> = {}): Backup => ({
  version: DB_VERSION,
  exportedAt: LATER,
  files: [],
  folders: [],
  annotations: [],
  settings: [],
  ...records,
})
const read = (value: unknown) => readBackupText(JSON.stringify(value))

test('폴더, 도면, 마크업과 측정, 설정이 든 백업을 그대로 읽음', () => {
  const backup = makeBackup({
    folders: [makeFolder('f1', '마산')],
    files: [makeDrawing(A, 'f1')],
    annotations: [makeMarks(A)],
    settings: [
      { name: 'lengthUnit', value: 'm', ...TIMES },
      { name: 'backgrounds', value: { model: 'light', layout: 'dark' }, ...TIMES },
    ],
  })
  expect(read(backup)).toEqual(backup)
})

test('더 높은 구조 버전은 모양을 보기 전에 새 버전이라고 알림', () => {
  expect(read({ version: DB_VERSION + 1, drawings: '모르는 모양' })).toBe('newer')
})

test.each([
  ['JSON이 아님', '{'],
  ['다른 JSON', '[]'],
  ['구조 버전이 없음', JSON.stringify({ ...makeBackup(), version: undefined })],
  ['해시가 아닌 도면 ID', JSON.stringify(makeBackup({ files: [makeDrawing('../a')] }))],
  ['같은 도면이 두 번', JSON.stringify(makeBackup({ files: [makeDrawing(A), makeDrawing(A)] }))],
  ['이름이 빈 폴더', JSON.stringify(makeBackup({ folders: [makeFolder('f1', ' ')] }))],
  [
    '서로의 안에 든 폴더',
    JSON.stringify(makeBackup({ folders: [makeFolder('f1', '가', 'f2'), makeFolder('f2', '나', 'f1')] })),
  ],
  ['모르는 단위', JSON.stringify({ ...makeBackup(), settings: [{ name: 'lengthUnit', value: 'px', ...TIMES }] })],
  ['시각이 아닌 값', JSON.stringify(makeBackup({ annotations: [makeMarks(A, '어제')] }))],
])('틀린 백업은 거부함: %s', (_, text) => {
  expect(readBackupText(text)).toBe('invalid')
})

test('ID가 같거나 같은 위치에 같은 이름인 폴더는 합치고, 그 안의 폴더는 합친 폴더 아래로', () => {
  const existing = [makeFolder('d1', '마산'), makeFolder('f2', '이름을 바꾼 폴더')]
  const incoming = [makeFolder('f3', '구조', 'f1'), makeFolder('f1', '마산'), makeFolder('f2', '용산')]
  const { added, ids } = planFolders(incoming, existing)
  expect(added).toEqual([makeFolder('f3', '구조', 'd1')])
  expect(Object.fromEntries(ids)).toEqual({ f1: 'd1', f2: 'f2', f3: 'f3' })
})

test('상위 폴더가 백업에 없는 폴더는 맨 위에 놓음', () => {
  expect(planFolders([makeFolder('f1', '구조', 'missing')], []).added).toEqual([makeFolder('f1', '구조')])
})

test('같은 백업을 두 번 넣어도 폴더가 더 생기지 않음', () => {
  // 맨 위로 올라온 폴더끼리 이름이 겹쳐 하나로 합쳐지는 경우까지
  const incoming = [
    makeFolder('f1', '구조', 'missing'),
    makeFolder('f2', '구조'),
    makeFolder('f3', '1층', 'f2'),
    makeFolder('f4', '1층', 'f1'),
  ]
  const first = planFolders(incoming, []).added
  expect(first).toHaveLength(2)
  expect(planFolders(incoming, first).added).toEqual([])
})

test('이미 있는 도면은 두고, 기록은 없으면 더하고 나중에 고친 쪽이 백업이면 바꿈', () => {
  const backup = makeBackup({
    files: [makeDrawing(A), makeDrawing(B)],
    annotations: [makeMarks(A, LATER), makeMarks(B), makeMarks('c'.repeat(64)), makeMarks('d'.repeat(64))],
  })
  const device = { folders: [], hashes: [A, 'c'.repeat(64)], annotations: [makeMarks(A)] }
  const plan = planImport(backup, device)
  expect(plan.drawings.map(({ hash }) => hash)).toEqual([B])
  expect(plan.replacedMarks.map(({ hash }) => hash)).toEqual([A])
  expect(plan.addedMarks.map(({ hash }) => hash)).toEqual(['c'.repeat(64)])
})

test('고친 시각이 같거나 기기 쪽이 최근이면 기기의 기록을 둠', () => {
  const backup = makeBackup({ annotations: [makeMarks(A), makeMarks(B)] })
  const device = { folders: [], hashes: [A, B], annotations: [makeMarks(A), makeMarks(B, LATER)] }
  expect(planImport(backup, device)).toMatchObject({ addedMarks: [], replacedMarks: [] })
})
