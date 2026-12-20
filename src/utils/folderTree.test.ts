import { describe, expect, test } from 'vitest'
import type { Folder } from '@/types/folder'
import {
  canPlaceFolder,
  countInside,
  findFolderNameProblem,
  getChildFolders,
  getFolderPath,
  getMoveTargets,
  normalizeFolderName,
} from './folderTree'

const createFolder = (id: string, name: string, parentId: string | null): Folder => ({
  id,
  name,
  parentId,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
})

const folders = [
  createFolder('office', '오피스', null),
  createFolder('plan', '평면도', 'office'),
  createFolder('floor10', '10층', 'plan'),
  createFolder('floor2', '2층', 'plan'),
  createFolder('cafe', '카페', null),
]

const listMoveTargets = (movingFolderId: string | null) =>
  getMoveTargets(folders, movingFolderId).map(({ folder, depth }) => `${depth} ${folder.name}`)

const findProblem = (name: string, parentId: string | null = null, id: string | null = null) =>
  findFolderNameProblem(folders, { id, name, parentId })

describe('경로와 개수', () => {
  test('아래 폴더는 이름순이고 숫자는 크기순', () => {
    expect(getChildFolders(folders, 'plan').map((folder) => folder.name)).toEqual(['2층', '10층'])
  })

  test('경로는 맨 위 폴더부터 그 폴더까지', () => {
    expect(getFolderPath(folders, 'floor2').map((folder) => folder.name)).toEqual(['오피스', '평면도', '2층'])
    expect(getFolderPath(folders, null)).toEqual([])
  })

  test('안의 개수는 아래 폴더의 것까지 모두 셈', () => {
    const drawings = [{ folderId: 'office' }, { folderId: 'floor2' }, { folderId: 'cafe' }, { folderId: null }]
    expect(countInside(folders, drawings, 'office')).toEqual({ folderCount: 3, drawingCount: 2 })
    expect(countInside(folders, drawings, 'floor10')).toEqual({ folderCount: 0, drawingCount: 0 })
  })
})

describe('옮길 수 있는 위치', () => {
  test.each(['office', 'plan', 'floor2'])('오피스 폴더는 자기 자신이나 그 아래(%s)로 옮길 수 없음', (parentId) => {
    expect(canPlaceFolder(folders, 'office', parentId)).toBe(false)
  })

  test('다른 폴더와 맨 위로는 옮길 수 있음', () => {
    expect(canPlaceFolder(folders, 'plan', 'cafe')).toBe(true)
    expect(canPlaceFolder(folders, 'plan', null)).toBe(true)
  })

  test('없어진 폴더로는 옮길 수 없음', () => {
    expect(canPlaceFolder(folders, 'plan', 'removed')).toBe(false)
  })

  test('위치 목록에서 옮기는 폴더와 그 아래는 빠지고 단계대로 보임', () => {
    expect(listMoveTargets('plan')).toEqual(['0 오피스', '0 카페'])
    expect(listMoveTargets(null)).toEqual(['0 오피스', '1 평면도', '2 2층', '2 10층', '0 카페'])
  })
})

describe('이름 검사', () => {
  test.each(['', '   '])('빈 이름("%s")을 막음', (name) => {
    expect(findProblem(name)).toBe('empty')
  })

  test('40자까지 되고 41자는 막음', () => {
    expect(findProblem('가'.repeat(40))).toBeNull()
    expect(findProblem('가'.repeat(41))).toBe('tooLong')
  })

  test('같은 위치의 같은 이름을 막고 다른 위치에서는 됨', () => {
    expect(findProblem(' 카페 ')).toBe('duplicate')
    expect(findProblem('카페', 'office')).toBeNull()
  })

  test('자모가 풀린 이름도 같은 이름으로 봄', () => {
    expect(findProblem('카페'.normalize('NFD'))).toBe('duplicate')
    expect(normalizeFolderName('카페'.normalize('NFD'))).toBe('카페')
  })

  test('이름을 그대로 두고 저장하는 것은 됨', () => {
    expect(findProblem('카페', null, 'cafe')).toBeNull()
  })
})
