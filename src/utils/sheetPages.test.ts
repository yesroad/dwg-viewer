import { expect, test } from 'vitest'
import { placeSheetPages } from './sheetPages'

const MM = 72 / 25.4
const box = (x: number, y: number, width: number, height: number) => ({
  min: { x, y },
  max: { x: x + width, y: y + height },
})

// 두 장(420 x 297)을 나란히 그린 범위를 실제 크기로 그린 쪽. 둘레에 2%씩 여백
const layout = { box: box(0, 0, 860, 297), frames: [box(0, 0, 420, 297), box(440, 0, 420, 297)], pointsPerUnit: MM }
const whole = { width: (860 * MM) / 0.96, height: (297 * MM) / 0.96 }

test('작은 장은 실제 크기의 쪽으로, 한 번에 그린 쪽에서 그 장의 왼쪽 아래가 쪽의 귀퉁이에 오게 놓음', () => {
  const [first, second] = placeSheetPages(whole.width, whole.height, layout)
  expect(first.width).toBeCloseTo(420 * MM)
  expect(first.height).toBeCloseTo(297 * MM)
  expect(first.scale).toBeCloseTo(1)
  expect(first.x).toBeCloseTo(-whole.width * 0.02)
  expect(first.y).toBeCloseTo(-whole.height * 0.02)
  expect(second.x).toBeCloseTo(-(whole.width * 0.02 + 440 * MM))
})

test('한 번에 그린 쪽이 용지 한계로 줄었으면 장마다 다시 키움', () => {
  const [first] = placeSheetPages(whole.width / 4, whole.height / 4, layout)
  expect(first.width).toBeCloseTo(420 * MM)
  expect(first.scale).toBeCloseTo(4)
})

test('A0보다 큰 장은 긴 변을 A0에 맞춤', () => {
  const big = { box: box(0, 0, 4200, 2970), frames: [box(0, 0, 4200, 2970)], pointsPerUnit: MM }
  const [page] = placeSheetPages(3370, 2383, big)
  expect(page.width).toBeCloseTo(1189 * MM)
  expect(page.height).toBeCloseTo(((1189 * 2970) / 4200) * MM)
})
