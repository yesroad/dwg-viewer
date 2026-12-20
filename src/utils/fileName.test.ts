import { expect, test } from 'vitest'
import { getBaseName } from './fileName'

test.each([
  ['..\\XREF\\X-GRID.dwg', 'X-GRID.dwg'],
  ['C:\\현장 도면\\1층 평면도.dwg', '1층 평면도.dwg'],
  ['./xref/X-WALL.dwg', 'X-WALL.dwg'],
  ['X-GRID', 'X-GRID'],
])('%s에서 파일 이름만 남김', (path, name) => {
  expect(getBaseName(path)).toBe(name)
})
