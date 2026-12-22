import { expect, test } from 'vitest'
import { findSheetFrames, toSheetBox, type PolylineShape } from './sheetFrame'

function rect(x: number, y: number, width: number, height: number, change: Partial<PolylineShape> = {}): PolylineShape {
  return {
    points: [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ],
    bulges: [0, 0, 0, 0],
    isClosed: true,
    ...change,
  }
}

const A1 = { width: 841, height: 594 }
const box = (x: number, y: number, width: number, height: number) => ({
  min: { x, y },
  max: { x: x + width, y: y + height },
})

test('용지 비율의 닫힌 직사각형은 도곽으로 봄', () => {
  expect(toSheetBox(rect(100, 200, A1.width, A1.height))).toEqual(box(100, 200, A1.width, A1.height))
})

test('세로로 세운 도곽도 긴 변과 짧은 변의 비율로 봄', () => {
  expect(toSheetBox(rect(0, 0, A1.height, A1.width))).toEqual(box(0, 0, A1.height, A1.width))
})

test('끝점을 처음 점과 같게 찍어 닫은 다섯 점짜리 폴리선도 도곽으로 봄', () => {
  const { points } = rect(0, 0, A1.width, A1.height)
  const shape = { points: [...points, points[0]], bulges: [0, 0, 0, 0, 0], isClosed: false }
  expect(toSheetBox(shape)).toEqual(box(0, 0, A1.width, A1.height))
})

test('열린 폴리선, 모서리가 둥근 사각형, 기울어진 사각형, 용지 비율이 아닌 사각형은 도곽이 아님', () => {
  expect(toSheetBox(rect(0, 0, A1.width, A1.height, { isClosed: false }))).toBeUndefined()
  expect(toSheetBox(rect(0, 0, A1.width, A1.height, { bulges: [0, 0.4, 0, 0] }))).toBeUndefined()
  const tilted = {
    points: [
      { x: 0, y: 0 },
      { x: 800, y: 100 },
      { x: 750, y: 700 },
      { x: -50, y: 600 },
    ],
    bulges: [0, 0, 0, 0],
    isClosed: true,
  }
  expect(toSheetBox(tilted)).toBeUndefined()
  expect(toSheetBox(rect(0, 0, 500, 480))).toBeUndefined()
  expect(toSheetBox(rect(0, 0, 3000, 500))).toBeUndefined()
})

test('겹선 도곽의 안쪽 선과 도곽 속 표의 칸은 빼고 바깥 도곽 하나로 셈', () => {
  const frames = findSheetFrames([
    rect(0, 0, A1.width, A1.height),
    rect(10, 10, A1.width - 20, A1.height - 20),
    rect(600, 20, 220, 150),
    rect(0, 0, A1.width, A1.height),
  ])
  expect(frames).toEqual([box(0, 0, A1.width, A1.height)])
})

test('크기가 다른 도곽은 함께 남기고, 가장 큰 도곽에 견주어 아주 작은 사각형은 뺌', () => {
  const frames = findSheetFrames([rect(0, 0, 1189, 841), rect(2000, 0, 297, 210), rect(3000, 0, 150, 100)])
  expect(frames).toEqual([box(0, 0, 1189, 841), box(2000, 0, 297, 210)])
})

test('위의 줄부터 왼쪽에서 오른쪽 순서로 놓음', () => {
  const frames = findSheetFrames([
    rect(1000, 0, A1.width, A1.height),
    rect(0, 1000, A1.width, A1.height),
    rect(0, 0, A1.width, A1.height),
    rect(1000, 1010, A1.width, A1.height),
  ])
  expect(frames).toEqual([
    box(0, 1000, A1.width, A1.height),
    box(1000, 1010, A1.width, A1.height),
    box(0, 0, A1.width, A1.height),
    box(1000, 0, A1.width, A1.height),
  ])
})

test('도곽이 없으면 빈 목록', () => {
  expect(findSheetFrames([])).toEqual([])
  expect(findSheetFrames([rect(0, 0, 100, 100)])).toEqual([])
})
