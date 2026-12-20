import { expect, test } from 'vitest'
import basic from '@/test/fixtures/basic.dxf?raw'
import gradient from '@/test/fixtures/gradient.dxf?raw'
import numbers from '@/test/fixtures/numbers.dxf?raw'
import paper from '@/test/fixtures/paper.dxf?raw'
import { isDrawingFile, readDrawingHeader } from './drawingFile'

const toContent = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0)).buffer

test.each(['평면도.dwg', 'PLAN.DWG', '1층.평면도.dxf'])('%s는 도면 파일', (fileName) => {
  expect(isDrawingFile(fileName)).toBe(true)
})

test.each(['평면도.pdf', '평면도.dwg.zip', '평면도dwg', 'dwg', ''])('"%s"은 도면 파일이 아님', (fileName) => {
  expect(isDrawingFile(fileName)).toBe(false)
})

test('DWG는 첫 여섯 글자로 버전까지 알아봄', () => {
  expect(readDrawingHeader(toContent('AC1032\0\0\0'))).toEqual({ format: 'dwg', version: 'AC1032' })
})

test.each([
  ['basic', basic],
  ['gradient', gradient],
  ['numbers', numbers],
  ['paper', paper],
])('직접 만든 시험 도면(%s)은 2007 형식의 DXF', (_, text) => {
  expect(readDrawingHeader(new TextEncoder().encode(text).buffer)).toEqual({ format: 'dxf', version: 'AC1021' })
})

test.each([
  ['버전이 적힌 것', '  0\r\nSECTION\r\n  2\r\nHEADER\r\n  9\r\n$ACADVER\r\n  1\r\nAC1015\r\n', 'AC1015'],
  ['앞에 주석이 있는 것', '999\n만든 프로그램\n  0\nSECTION\n  2\nHEADER\n  9\n$ACADVER\n  1\nAC1027\n', 'AC1027'],
  ['버전이 없는 것', '0\nSECTION\n2\nENTITIES\n', null],
  ['이진 형식', 'AutoCAD Binary DXF\r\n\x1a\0\0\0SECTION\0\x02\0HEADER\0\x09\0$ACADVER\0\x01\0AC1018\0', 'AC1018'],
])('DXF를 알아봄: %s', (_, text, version) => {
  expect(readDrawingHeader(toContent(text))).toEqual({ format: 'dxf', version })
})

test.each(['%PDF-1.7\n', 'PK\x03\x04', '도면이 아닌 글', ''])('도면이 아닌 내용("%s")은 모르는 형식', (text) => {
  expect(readDrawingHeader(new TextEncoder().encode(text).buffer)).toBeNull()
})
