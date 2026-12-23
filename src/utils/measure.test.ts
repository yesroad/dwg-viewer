import { expect, test } from 'vitest'
import {
  describeMeasurement,
  describeSegments,
  getArea,
  getDistance,
  getPathLength,
  getSegmentLengths,
  isCrossed,
  isCrossing,
} from './measure'

const toPoints = (...pairs: [number, number][]) => pairs.map(([x, y]) => ({ x, y }))

test.each([
  ['가로', toPoints([1000, 500], [5500, 500]), { length: 4500, deltaX: 4500, deltaY: 0 }],
  ['대각선', toPoints([0, 0], [-3000, 4000]), { length: 5000, deltaX: -3000, deltaY: 4000 }],
  ['같은 점', toPoints([7, 7], [7, 7]), { length: 0, deltaX: 0, deltaY: 0 }],
])('거리: %s', (_, points, expected) => {
  expect(getDistance(points)).toEqual(expected)
})

test('연속 거리는 구간마다의 길이를 차례로 내고 모두 더함', () => {
  const path = toPoints([0, 0], [4500, 0], [4500, 3000], [1500, 7000], [1500, 7000.5])
  expect(getSegmentLengths(path)).toEqual([4500, 3000, 5000, 0.5])
  expect(getPathLength(path)).toBe(12500.5)
})

test('점이 하나뿐이면 구간이 없고 길이는 0', () => {
  expect(getSegmentLengths(toPoints([7, 7]))).toEqual([])
  expect(getPathLength(toPoints([7, 7]))).toBe(0)
})

test.each([
  ['직사각형', toPoints([0, 0], [6000, 0], [6000, 4000], [0, 4000]), 24_000_000],
  ['시계 방향으로 찍은 직사각형', toPoints([0, 0], [0, 4000], [6000, 4000], [6000, 0]), 24_000_000],
  ['ㄱ자', toPoints([0, 0], [6, 0], [6, 4], [4, 4], [4, 2], [0, 2]), 16],
  ['삼각형', toPoints([0, 0], [10, 0], [0, 10]), 50],
])('면적: %s', (_, points, expected) => {
  expect(getArea(points)).toBe(expected)
})

test('원점에서 아주 먼 작은 도형도 면적이 정확함', () => {
  const far = toPoints([0, 0], [10, 0], [10, 10], [0, 10]).map(({ x, y }) => ({ x: x + 2e8, y: y + 5e8 }))
  expect(getArea(far)).toBe(100)
})

test('둘레의 선이 엇갈리면 알아봄', () => {
  expect(isCrossed(toPoints([0, 0], [10, 0], [0, 5], [10, 5]))).toBe(true)
  expect(isCrossed(toPoints([0, 0], [10, 0], [10, 5], [0, 5]))).toBe(false)
  expect(isCrossed(toPoints([0, 0], [6, 0], [6, 4], [4, 4], [4, 2], [0, 2]))).toBe(false)
})

test('이웃한 선이 한 줄이거나 점에서 닿기만 하면 엇갈린 것이 아님', () => {
  expect(isCrossed(toPoints([0, 0], [5, 0], [10, 0], [10, 10]))).toBe(false)
  expect(isCrossed(toPoints([0, 0], [10, 0], [10, 10], [5, 0]))).toBe(false)
})

test('다음 점으로 이은 선이 앞의 선을 가로지르면 알아봄', () => {
  const path = toPoints([0, 0], [10, 10], [10, 0])
  expect(isCrossing(path, { x: 0, y: 10 })).toBe(true)
  expect(isCrossing(path, { x: 5, y: -5 })).toBe(false)
})

test('점이 하나뿐이거나 바로 앞의 선을 되짚어 가면 가로지른 것이 아님', () => {
  expect(isCrossing(toPoints([0, 0]), { x: 5, y: 5 })).toBe(false)
  expect(isCrossing(toPoints([0, 0], [10, 0]), { x: 5, y: 0 })).toBe(false)
})

test('거리에는 고른 단위를 붙이고, 배치의 뷰포트 밖에서 잰 거리는 앞에 용지를 붙여 mm로 적음', () => {
  const points = toPoints([0, 0], [3000, 4000])
  expect(describeMeasurement({ kind: 'distance', points, isOnPaper: false }, 'cm')).toBe('5,000 cm')
  expect(describeMeasurement({ kind: 'distance', points, isOnPaper: true }, 'cm')).toBe('용지 5,000 mm')
})

test('연속 거리는 구간이 둘 이상일 때만 합계라고 적고, 구간에는 단위를 빼고 적음', () => {
  const points = toPoints([0, 0], [4500, 0], [4500, 3000])
  const path = { kind: 'path', points, isOnPaper: false } as const
  expect(describeMeasurement(path, 'm')).toBe('합계 7,500 m')
  expect(describeSegments(path, 'm')).toEqual(['4,500', '3,000'])
  expect(describeMeasurement({ ...path, isOnPaper: true }, 'm')).toBe('용지 합계 7,500 mm')
  expect(describeMeasurement({ ...path, points: points.slice(0, 2) }, 'm')).toBe('4,500 m')
})

test('면적은 ㎡와 평을 함께 적고, 둘레의 선이 엇갈리면 적지 않음', () => {
  const square = toPoints([0, 0], [10000, 0], [10000, 10000], [0, 10000])
  expect(describeMeasurement({ kind: 'area', points: square, isOnPaper: false }, 'mm')).toBe('100 ㎡ (30.25평)')
  const crossed = toPoints([0, 0], [10, 10], [10, 0], [0, 10])
  expect(describeMeasurement({ kind: 'area', points: crossed, isOnPaper: false }, 'mm')).toBeNull()
})
