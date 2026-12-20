import { expect, test } from '@playwright/test'
import { openFiles } from './library.ts'
import { getCorners, getMeasureButton, getMeasured, NEAR, press, startMeasuring } from './measure.ts'
import {
  getBox,
  hasMeasureLine,
  openFixture,
  readScreen,
  switchLayout,
  waitForDrawing,
  waitForNextDrawing,
} from './screen.ts'

// 다시 그리는 데 시간이 걸리는 도면
const HEAVY_DRAWING = [
  '0\nSECTION\n2\nENTITIES',
  ...Array.from({ length: 60_000 }, (_, i) => ['0\nLINE\n8\n0\n10', i, 20, 0, 11, i + 1, 21, 9000].join('\n')),
  '0\nENDSEC\n0\nEOF\n',
].join('\n')

test('배치에서는 뷰포트 안을 재면 실제 크기로, 밖을 재면 용지 크기로 보이고, 잰 배치에서만 보인다', async ({
  page,
}) => {
  await openFixture(page, 'paper.dxf')
  const canvas = await getBox(page, 'canvas')
  const { left, top } = await readScreen(page)
  // 뷰포트에 비친 폭 6,000인 벽의 왼쪽 위. 이 창 크기에서는 벽의 폭이 470px
  const wall = { x: canvas.x + left + NEAR, y: canvas.y + top - NEAR }
  const abovePort = { x: wall.x, y: wall.y - 60 }

  await startMeasuring(page, '거리')
  await press(page, wall)
  await press(page, { x: wall.x + 470, y: wall.y })
  await expect(getMeasured(page)).toHaveText('거리6,000 mmΔX 6,000ΔY 0')

  await switchLayout(page, '모형')
  await expect(getMeasured(page)).toHaveCount(0)
  await switchLayout(page, 'Layout1')
  await expect(getMeasured(page)).toHaveText('거리6,000 mmΔX 6,000ΔY 0')

  await startMeasuring(page, '거리')
  await press(page, abovePort)
  await press(page, wall)
  await expect(getMeasured(page)).toHaveText(/^용지 거리\d\d(\.\d)? mm/)
})

test('배경을 바꿔도 잰 값과 선이 남는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [from, , to] = await getCorners(page)
  // 대각선에서 글자가 없는 자리
  const onLine = { x: from.x + (to.x - from.x) * 0.35, y: from.y + (to.y - from.y) * 0.35 + NEAR / 2 }
  await startMeasuring(page, '거리')
  await press(page, from)
  await press(page, to)

  await page.getByLabel('배경').selectOption('light')
  await expect(getMeasured(page)).toHaveText('거리26,832.8 mmΔX 24,000ΔY -12,000')
  expect((await readScreen(page)).background).toBe('255,255,255')
  expect(await hasMeasureLine(page, onLine.x, onLine.y)).toBe(true)
})

test('다시 그리는 동안 새로 재기 시작하면 앞에 잰 것이 되살아나지 않는다', async ({ page }) => {
  await page.goto('/')
  await openFiles(page, { name: '큰 도면.dxf', content: HEAVY_DRAWING })
  await waitForDrawing(page)
  await startMeasuring(page, '거리')
  await press(page, { x: 400, y: 300 })
  await press(page, { x: 600, y: 400 })
  await expect(getMeasured(page)).toBeVisible()

  await page.getByLabel('배경').selectOption('light')
  await startMeasuring(page, '거리')
  await press(page, { x: 500, y: 300 })
  await expect(page.getByText('배경을 바꾸는 중이에요')).toBeVisible()
  await expect(page.getByText('배경을 바꾸는 중이에요')).toHaveCount(0)
  await expect(getMeasured(page)).toHaveCount(0)
})

test('재는 중에 목록으로 나가 다른 도면을 열어도 처음부터 다시 잴 수 있다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [from, , to] = await getCorners(page)
  await startMeasuring(page, '면적')
  await press(page, from)
  await openFiles(page, 'numbers.dxf')
  await waitForNextDrawing(page, 'numbers.dxf')
  await expect(getMeasured(page)).toHaveCount(0)
  await expect(getMeasureButton(page)).toBeEnabled()

  await page.getByRole('link', { name: /texts\.dxf/ }).click()
  await waitForNextDrawing(page, 'texts.dxf')
  await startMeasuring(page, '거리')
  await press(page, from)
  await press(page, to)
  await expect(getMeasured(page)).toContainText('26,832.8 mm')
})
