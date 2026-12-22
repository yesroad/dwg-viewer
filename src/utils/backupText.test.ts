import { expect, test } from 'vitest'
import type { ImportPreview } from '@/types/backup'
import { describePreview } from './backupText'

const MB = 1024 * 1024
const PREVIEW: ImportPreview = {
  folderCount: 5,
  drawingCount: 7,
  newFolderCount: 1,
  newDrawingCount: 3,
  addedMarkCount: 0,
  replacedMarkCount: 0,
  neededBytes: 4 * MB,
  freeBytes: 100 * MB,
}
const SAME = { ...PREVIEW, newFolderCount: 0, newDrawingCount: 0, neededBytes: 0 }

test('든 것, 새로 추가되는 것, 이미 있는 것, 공간을 차례로 알림', () => {
  expect(describePreview(PREVIEW, false)).toEqual({
    lines: [
      '폴더 5개, 도면 7개가 들어 있어요.',
      '새로 추가: 폴더 1개, 도면 3개',
      '이미 있는 도면: 4개(그대로 둬요)',
      '필요한 공간: 4.0 MB, 남은 공간: 약 100.0 MB',
    ],
    isBlocked: false,
  })
})

test('남은 공간을 모르면 필요한 공간만 알리고 막지 않음', () => {
  const { lines, isBlocked } = describePreview({ ...PREVIEW, freeBytes: null }, false)
  expect(lines).toContain('필요한 공간: 4.0 MB')
  expect(isBlocked).toBe(false)
})

test('공간이 모자라면 막음', () => {
  expect(describePreview({ ...PREVIEW, freeBytes: MB }, false).isBlocked).toBe(true)
})

test('바뀌는 것이 마크업뿐이면 기기 것을 두기로 할 때 넣을 것이 없음', () => {
  const preview = { ...SAME, replacedMarkCount: 2 }
  expect(describePreview(preview, false).lines).toContain('마크업과 측정이 바뀌는 도면: 2개')
  expect(describePreview(preview, false).isBlocked).toBe(false)
  expect(describePreview(preview, true)).toMatchObject({ isBlocked: true })
})
