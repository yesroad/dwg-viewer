import { expect, test } from '@playwright/test'
import { mapInOrder } from '../src/utils/inOrder.ts'
import { getSpot } from './markup.ts'
import { getMeasured, press, startMeasuring } from './measure.ts'
import { openFixture } from './screen.ts'

test.use({ viewport: { width: 1280, height: 800 } })

// 시험 도면의 치수 6,000은 두 끝에 지름 200인 점(도트)이 있음. 왼쪽 끝과 오른쪽 끝에서 벗어난 만큼
const PRESSED = [
  { place: '점의 가장자리', left: [-5, 0], right: [5, 0] },
  { place: '점 앞에서 잘린 치수선', left: [15, 0], right: [-15, 0] },
  { place: '점과 치수보조선이 만나는 자리', left: [0, -8], right: [0, 8] },
]

test('치수선 끝의 점이나 그 둘레를 눌러도 치수에 적힌 값으로 잰다', async ({ page }) => {
  await openFixture(page, 'dimension.dxf')
  const at = await getSpot(page)
  const [from, to] = [at(0.125, 0.375), at(0.875, 0.375)]
  await mapInOrder(PRESSED, async ({ place, left, right }) => {
    await startMeasuring(page, '거리')
    await press(page, { x: from.x + left[0], y: from.y + left[1] })
    // 앞에 잰 값을 새 값으로 잘못 읽지 않으려고 지워진 것부터 확인
    await expect(getMeasured(page)).toHaveCount(0)
    await press(page, { x: to.x + right[0], y: to.y + right[1] })
    await expect(getMeasured(page), place).toHaveText('거리6,000 mmΔX 6,000ΔY 0')
  })
})
