import { expect, test } from 'vitest'
import { getBaseName, getSheetFileName, replaceExtension } from './fileName'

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

test.each([
  ['창호 상세도.dwg', 3, 29, '창호 상세도-03.png'],
  ['창호 상세도.dwg', 12, 29, '창호 상세도-12.png'],
  ['A-101.DXF', 1, 1, 'A-101-1.png'],
  ['1.2층 평면도 rev.3.dwg', 7, 16, '1.2층 평면도 rev.3-07.png'],
])('%s의 %i번째 장(마지막 %i장)은 %s', (name, number, lastNumber, sheetName) => {
  expect(getSheetFileName(name, number, lastNumber, 'png')).toBe(sheetName)
})
