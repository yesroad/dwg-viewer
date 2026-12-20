import { expect, test } from 'vitest'
import { addMargin, intersectRegions } from './region'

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
