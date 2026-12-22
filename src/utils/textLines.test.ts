import { expect, test } from 'vitest'
import type { TextPiece } from '@/types/pdf'
import { joinPieces } from './textLines'

const piece = (text: string, x: number, y: number, width: number, angle = 0): TextPiece => ({
  text,
  start: { x, y },
  angle,
  width,
  height: 10,
})

const getTexts = (...pieces: TextPiece[]) => joinPieces(pieces).map(({ text }) => text)

test('이어 쓴 조각은 한 줄로 잇고 벌어진 곳은 띄움', () => {
  expect(
    getTexts(piece('현장', 0, 100, 20), piece(' ', 20, 100, 5), piece('확인', 25, 100, 20), piece('용', 45, 100, 10)),
  ).toEqual(['현장 확인용'])
})

test('글자 사이를 띄운 실명도 한 줄', () => {
  expect(getTexts(piece('사', 0, 100, 10), piece('무', 25, 100, 10), piece('실', 50, 100, 10))).toEqual(['사 무 실'])
})

test('멀리 떨어진 칸, 다른 줄, 뒤로 돌아간 글은 나눔', () => {
  expect(getTexts(piece('번호', 0, 100, 20), piece('이름', 60, 100, 20))).toEqual(['번호', '이름'])
  expect(getTexts(piece('위', 0, 100, 10), piece('아래', 10, 112, 20))).toEqual(['위', '아래'])
  expect(getTexts(piece('뒤', 100, 100, 10), piece('앞', 0, 100, 10))).toEqual(['뒤', '앞'])
})

test('빈 조각만 있으면 줄이 없음', () => {
  expect(getTexts(piece('', 0, 0, 0), piece('  ', 0, 0, 10))).toEqual([])
})

test('글자를 감싸는 범위. 세워 쓴 글자는 세로로 긴 범위', () => {
  expect(joinPieces([piece('가로', 50, 100, 20)])[0]).toMatchObject({
    region: { x: 50, y: 90, width: 20, height: 12 },
    letterHeight: 10,
  })
  // 아래에서 위로 읽는 글자
  const [line] = joinPieces([piece('세', 50, 100, 10, -Math.PI / 2), piece('로', 50, 90, 10, -Math.PI / 2)])
  expect(line.text).toBe('세로')
  expect(line.region.x).toBeCloseTo(40)
  expect(line.region.y).toBeCloseTo(80)
  expect(line.region.width).toBeCloseTo(12)
  expect(line.region.height).toBeCloseTo(20)
})
