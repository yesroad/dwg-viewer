import { expect, test } from 'vitest'
import { addMargin, getPointsRegion, intersectRegions, touchesRegion, unionRegions } from './region'

const screen = { x: 0, y: 0, width: 400, height: 700 }

test('여백은 긴 변을 기준으로 네 변에 똑같이 더함', () => {
  expect(addMargin({ x: 10, y: 20, width: 100, height: 50 }, 0.1)).toEqual({ x: 0, y: 10, width: 120, height: 70 })
})

test('화면 안에 다 보이는 도면은 도면의 범위 그대로', () => {
  const drawing = { x: 20, y: 200, width: 360, height: 240 }
  expect(intersectRegions(screen, drawing)).toEqual(drawing)
})

test('확대해서 화면을 벗어난 도면은 보이는 부분만 남김', () => {
  expect(intersectRegions(screen, { x: -500, y: 300, width: 2000, height: 1000 })).toEqual({
    x: 0,
    y: 300,
    width: 400,
    height: 400,
  })
})

test('화면 밖으로 다 밀려난 도면은 겹치는 부분이 없음', () => {
  expect(intersectRegions(screen, { x: 400, y: 0, width: 300, height: 300 })).toBeUndefined()
  expect(intersectRegions(screen, { x: 0, y: -900, width: 300, height: 300 })).toBeUndefined()
})

test('점들을 감싸는 범위는 가장 바깥 점까지', () => {
  expect(
    getPointsRegion([
      { x: 30, y: 80 },
      { x: -10, y: 20 },
      { x: 50, y: 40 },
    ]),
  ).toEqual({
    x: -10,
    y: 20,
    width: 60,
    height: 60,
  })
})

test('점이 없으면 감쌀 범위가 없음', () => {
  expect(getPointsRegion([])).toBeUndefined()
})

test('도면 밖에 적은 마크업까지 합친 범위는 둘을 모두 감쌈', () => {
  const drawing = { x: 100, y: 100, width: 200, height: 100 }
  expect(unionRegions(drawing, { x: 250, y: 20, width: 150, height: 0 })).toEqual({
    x: 100,
    y: 20,
    width: 300,
    height: 180,
  })
})

test('수평으로 잰 거리처럼 두께가 0인 범위도 장에 닿은 것으로 봄', () => {
  const sheet = { x: 0, y: 0, width: 100, height: 70 }
  expect(touchesRegion(sheet, { x: 10, y: 30, width: 50, height: 0 })).toBe(true)
  expect(touchesRegion(sheet, { x: 110, y: 30, width: 50, height: 0 })).toBe(false)
})
