import { expect, test } from 'vitest'
import { FOUND_LETTER_PX } from '@/constants/limits'
import type { Box } from '@/types/engine'
import { getTextView } from './textView'

const canvas = { width: 900, height: 600 }
const roomName: Box = { min: { x: 1000, y: 2000 }, max: { x: 1480, y: 2120 } }
const base = { textBox: roomName, letterHeight: 120, canvas, coveredWidth: 0, fittedPixelSize: 100 }

const getWidth = ({ min, max }: Box) => max.x - min.x
const getCenter = ({ min, max }: Box) => ({ x: (min.x + max.x) / 2, y: (min.y + max.y) / 2 })

test('글자 높이를 정한 크기로 맞추고 문자를 한가운데에 둠', () => {
  const view = getTextView(base)
  expect((base.letterHeight / getWidth(view)) * canvas.width).toBeCloseTo(FOUND_LETTER_PX)
  expect(getCenter(view)).toEqual(getCenter(roomName))
})

test('화면보다 긴 문자는 다 보이게 줄임', () => {
  const longText: Box = { min: { x: 0, y: 0 }, max: { x: 12_000, y: 120 } }
  const view = getTextView({ ...base, textBox: longText })
  expect(view.min.x).toBeLessThan(longText.min.x)
  expect(view.max.x).toBeGreaterThan(longText.max.x)
  expect(getWidth(view)).toBeLessThan(getWidth(longText) * 1.1)
})

test('세로로 긴 문자도 다 보이게 줄임', () => {
  const tallText: Box = { min: { x: 0, y: 0 }, max: { x: 120, y: 12_000 } }
  const view = getTextView({ ...base, textBox: tallText })
  expect(view.min.y).toBeLessThan(tallText.min.y)
  expect(view.max.y).toBeGreaterThan(tallText.max.y)
})

test('아주 큰 글자라도 전체 보기보다 작게 보이지 않음', () => {
  const view = getTextView({ ...base, fittedPixelSize: 2 })
  expect(getWidth(view)).toBeCloseTo(canvas.width * 2)
})

test('서랍이 오른쪽을 가리면 남은 자리의 한가운데에 둠', () => {
  const view = getTextView({ ...base, coveredWidth: 300 })
  const pixelSize = getWidth(view) / canvas.width
  expect((getCenter(roomName).x - view.min.x) / pixelSize).toBeCloseTo(300)
})
