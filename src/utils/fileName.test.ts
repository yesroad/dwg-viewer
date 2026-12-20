import { expect, test } from 'vitest'
import { getBaseName, replaceExtension } from './fileName'

test.each([
  ['..\\XREF\\X-GRID.dwg', 'X-GRID.dwg'],
  ['C:\\현장 도면\\1층 평면도.dwg', '1층 평면도.dwg'],
  ['./xref/X-WALL.dwg', 'X-WALL.dwg'],
  ['X-GRID', 'X-GRID'],
])('%s에서 파일 이름만 남김', (path, name) => {
  expect(getBaseName(path)).toBe(name)
})

test.each([
  ['1층 평면도.dwg', '1층 평면도.png'],
  ['A-101.DXF', 'A-101.png'],
  ['1.2층 평면도 rev.3.dwg', '1.2층 평면도 rev.3.png'],
])('%s의 확장자만 바꿈', (name, imageName) => {
  expect(replaceExtension(name, 'png')).toBe(imageName)
})
