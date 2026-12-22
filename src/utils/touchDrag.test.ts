import { expect, test } from 'vitest'
import { getDrag, getWheelScale } from './touchDrag'

test('한 손가락이면 배율은 그대로 두고 손가락을 따라 옮긴다', () => {
  expect(getDrag([{ x: 10, y: 20 }], [{ x: 40, y: 5 }])).toEqual({
    from: { x: 10, y: 20 },
    to: { x: 40, y: 5 },
    scale: 1,
  })
})

test('두 손가락을 벌리면 손가락 사이를 중심으로 벌린 만큼 커진다', () => {
  const before = [
    { x: 100, y: 100 },
    { x: 200, y: 100 },
  ]
  const after = [
    { x: 50, y: 100 },
    { x: 250, y: 100 },
  ]
  expect(getDrag(before, after)).toEqual({ from: { x: 150, y: 100 }, to: { x: 150, y: 100 }, scale: 2 })
})

test('두 손가락을 나란히 끌면 배율은 그대로 두고 옮긴다', () => {
  const before = [
    { x: 100, y: 100 },
    { x: 200, y: 100 },
  ]
  const after = [
    { x: 130, y: 160 },
    { x: 230, y: 160 },
  ]
  expect(getDrag(before, after)).toEqual({ from: { x: 150, y: 100 }, to: { x: 180, y: 160 }, scale: 1 })
})

test('셋째 손가락은 보지 않는다', () => {
  const two = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
  ]
  expect(getDrag([...two, { x: 50, y: 50 }], [...two, { x: 90, y: 90 }])).toEqual({
    from: { x: 50, y: 0 },
    to: { x: 50, y: 0 },
    scale: 1,
  })
})

test('휠을 위로 굴리면 커지고 아래로 굴리면 같은 만큼 작아짐', () => {
  const larger = getWheelScale(-100, false)
  expect(larger).toBeCloseTo(1.29, 2)
  expect(larger * getWheelScale(100, false)).toBeCloseTo(1)
})

test('트랙패드로 벌린 작은 값은 키우고, Ctrl을 누르고 굴린 휠은 한 칸만큼만', () => {
  expect(getWheelScale(-4, true)).toBeCloseTo(getWheelScale(-40, false))
  expect(getWheelScale(-120, true)).toBeCloseTo(getWheelScale(-100, false))
})
