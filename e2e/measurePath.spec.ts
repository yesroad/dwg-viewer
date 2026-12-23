import { expect, test, type Page } from '@playwright/test'
import { mapInOrder } from '../src/utils/inOrder.ts'
import { openFiles } from './library.ts'
import { getSpot } from './markup.ts'
import {
  getCorners,
  getGuide,
  getMeasureButton,
  getMeasured,
  NEAR,
  PANEL,
  press,
  pressAll,
  startMeasuring,
  startMeasuringByTouch,
} from './measure.ts'
import {
  expectFrame,
  getBox,
  hasMeasureLine,
  openFixture,
  readFrame,
  readScreen,
  selectBackground,
  switchLayout,
  waitForNextDrawing,
} from './screen.ts'
import { createTouch } from './touch.ts'

// 시험 도면은 가로 24,000, 세로 12,000
const ROUND = '연속 거리60,000 mm24,000 + 12,000 + 24,000'

const getLines = (page: Page) => page.locator('canvas.ml-html-canvas')

// 왼쪽 위부터 시계 방향으로 세 변
async function measureRound(page: Page) {
  const corners = await getCorners(page)
  await startMeasuring(page, '연속 거리')
  await pressAll(page, corners)
  await page.keyboard.press('Enter')
  await expect(getMeasureButton(page)).toBeEnabled()
  await expect(getMeasured(page)).toHaveText(ROUND)
  return corners
}

test('꺾이는 곳마다 눌러 Enter로 끝내면 구간별 길이와 합계가 보인다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third, fourth] = await getCorners(page)
  await startMeasuring(page, '연속 거리')
  const finishButton = page.getByRole('button', { name: /^완료/ })
  await press(page, first)
  await expect(getGuide(page, '다음 점을 누르세요.')).toBeVisible()
  await expect(finishButton).toBeDisabled()
  await press(page, second)
  await expect(getGuide(page, '다음 점을 누르거나 완료하세요.')).toBeVisible()
  await expect(finishButton).toBeEnabled()
  // 같은 자리를 또 눌러도 구간으로 세지 않음
  await press(page, second)
  await press(page, third)
  await press(page, fourth)
  await page.keyboard.press('Enter')

  await expect(getMeasured(page)).toHaveText(ROUND)
  await expect(getMeasureButton(page)).toBeEnabled()
  await expect(page.locator('.ml-html-badge:visible')).toHaveCount(0)
  expect(await hasMeasureLine(page, (first.x + second.x) / 2, first.y + NEAR)).toBe(true)
  expect(await hasMeasureLine(page, second.x - NEAR, (second.y + third.y) / 2)).toBe(true)
})

test('앞의 선을 가로질러도 이어서 재고, 재는 동안에는 방금 잰 구간 셋만 보인다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third, fourth] = await getCorners(page)
  await startMeasuring(page, '연속 거리')
  await pressAll(page, [first, third, second, fourth, first])
  await expect(getMeasured(page)).toHaveText('연속 거리77,665.6 mm… + 12,000 + 26,832.8 + 12,000')
  await page.getByRole('button', { name: /^완료/ }).click()
  await expect(getMeasured(page)).toHaveText('연속 거리77,665.6 mm26,832.8 + 12,000 + 26,832.8 + 12,000')
})

test('Esc로 취소하면 여러 구간을 찍었어도 아무것도 남지 않는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third] = await getCorners(page)
  await startMeasuring(page, '연속 거리')
  await pressAll(page, [first, second, third])
  await expect(getMeasured(page)).toContainText('36,000 mm')
  await page.keyboard.press('Escape')
  await expect(getMeasureButton(page)).toBeEnabled()
  await expect(getMeasured(page)).toHaveCount(0)
  await expect(getLines(page)).toHaveCount(0)
})

test('여러 번 재거나 지워도 앞에 그린 선이 화면 뒤에 남지 않는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third] = await getCorners(page)
  await mapInOrder(['거리', '거리', '연속 거리', '면적', '연속 거리'] as const, async (kind) => {
    await startMeasuring(page, kind)
    await pressAll(page, kind === '거리' ? [first, second] : [first, second, third])
    if (kind !== '거리') await page.keyboard.press('Enter')
    await expect(getMeasureButton(page)).toBeEnabled()
    await expect(getLines(page)).toHaveCount(1)
  })
  await page.getByRole('button', { name: '측정 지우기' }).click()
  await expect(getMeasured(page)).toHaveCount(0)
  await expect(getLines(page)).toHaveCount(0)
})

test('배경과 배치를 바꾸거나 도면을 다시 열어도 경로와 값이 남는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second] = await measureRound(page)
  const hasLine = () => hasMeasureLine(page, (first.x + second.x) / 2, first.y + NEAR)

  await selectBackground(page, '흰색')
  await expect(getMeasured(page)).toHaveText(ROUND)
  expect(await hasLine()).toBe(true)
  await switchLayout(page, 'Layout1')
  await expect(getMeasured(page)).toHaveCount(0)
  await switchLayout(page, '모형')
  await expect(getMeasured(page)).toHaveText(ROUND)

  await openFiles(page, 'numbers.dxf')
  await waitForNextDrawing(page, 'numbers.dxf')
  await expect(getMeasured(page)).toHaveCount(0)
  await page.getByRole('link', { name: /texts\.dxf/ }).click()
  await waitForNextDrawing(page, 'texts.dxf')
  await expect(getMeasured(page)).toHaveText(ROUND)
  await expect(getLines(page)).toHaveCount(1)
  expect(await hasLine()).toBe(true)
})

test('배치의 뷰포트 안에서는 실제 크기로, 밖으로 나가면 용지 크기로 잰다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  const canvas = await getBox(page, 'canvas')
  const { left, top } = await readScreen(page)
  // 뷰포트에 비친 폭 6,000인 벽의 왼쪽 위. 이 창 크기에서는 벽의 폭이 470px
  const wall = { x: canvas.x + left + NEAR, y: canvas.y + top - NEAR }
  const wallEnd = { x: wall.x + 470, y: wall.y }

  await startMeasuring(page, '연속 거리')
  await pressAll(page, [wall, wallEnd, wall])
  await page.keyboard.press('Enter')
  await expect(getMeasured(page)).toHaveText('연속 거리12,000 mm6,000 + 6,000')

  await startMeasuring(page, '연속 거리')
  await pressAll(page, [wall, wallEnd, { x: wall.x, y: wall.y - 60 }])
  await page.keyboard.press('Enter')
  await expect(getMeasured(page)).toHaveText(/^용지 연속 거리[\d,.]+ mm/)
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })

  test('밀어서 볼 구간이 없으면 구간 목록 위에서 끌어도 도면이 움직인다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    const at = await getSpot(page)
    await startMeasuringByTouch(page, '연속 거리')
    await mapInOrder([at(0.1, 0.1), at(0.5, 0.1), at(0.5, 0.5)], ({ x, y }) => page.touchscreen.tap(x, y))
    await page.locator(PANEL).getByRole('button', { name: '확인' }).tap()
    await expect(page.locator(PANEL)).toBeHidden()

    const { left, top, right, bottom } = await readFrame(page)
    const list = (await getMeasured(page).getByText(' + ').boundingBox())!
    const from = { x: list.x + list.width / 2, y: list.y + list.height / 2 }
    const touch = await createTouch(page)
    await touch('touchStart', from)
    await touch('touchMove', { x: from.x + 5, y: from.y + 20 })
    await touch('touchMove', { x: from.x + 10, y: from.y + 40 })
    await touch('touchEnd')
    await expectFrame(page, { left: left + 10, top: top + 40, right: right + 10, bottom: bottom + 40 })
  })

  test('엔진의 패널로 끝내고, 구간이 많으면 도면을 덜 가리게 목록을 밀어서 본다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    const at = await getSpot(page)
    await startMeasuringByTouch(page, '연속 거리')
    // 위아래를 오가는 지그재그
    const spots = Array.from({ length: 21 }, (_, i) => at(0.05 + 0.045 * i, i % 2 ? 0.35 : 0.65))
    await mapInOrder(spots, ({ x, y }) => page.touchscreen.tap(x, y))
    await page.locator(PANEL).getByRole('button', { name: '확인' }).tap()
    await expect(page.locator(PANEL)).toBeHidden()

    await expect(getMeasured(page)).toHaveText(/^연속 거리[\d,.]+ mm([\d,.]+ \+ ){19}[\d,.]+$/)
    const pill = await getBox(page, '[aria-label="측정값"]')
    expect(pill.height).toBeLessThan(160)
    const list = getMeasured(page).getByText(' + ')
    expect(await list.evaluate(({ scrollHeight, clientHeight }) => scrollHeight > clientHeight)).toBe(true)
    await page.mouse.move(pill.x + pill.width / 2, pill.bottom - 30)
    await page.mouse.wheel(0, 500)
    await expect.poll(() => list.evaluate(({ scrollTop }) => scrollTop)).toBeGreaterThan(0)
  })
})
