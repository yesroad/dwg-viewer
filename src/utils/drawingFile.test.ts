import { expect, test } from 'vitest'
import { isDrawingFile } from './drawingFile'

test.each(['평면도.dwg', 'PLAN.DWG', '1층.평면도.dxf'])('%s는 도면 파일', (fileName) => {
  expect(isDrawingFile(fileName)).toBe(true)
})

test.each(['평면도.pdf', '평면도.dwg.zip', '평면도dwg', 'dwg', ''])('"%s"은 도면 파일이 아님', (fileName) => {
  expect(isDrawingFile(fileName)).toBe(false)
})
