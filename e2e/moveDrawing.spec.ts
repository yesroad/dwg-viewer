import { expect, test, type Page } from '@playwright/test'
import { openFixture, readScreen } from './screen.ts'

const DRAG = { x: 60, y: 40 }

async function dragMouse(page: Page) {
  await page.mouse.move(500, 300)
  await page.mouse.down()
  await page.mouse.move(500 + DRAG.x, 300 + DRAG.y, { steps: 4 })
  await page.mouse.up()
}

test('왼쪽 버튼으로 끌면 배치를 바꾼 뒤에도 도면이 움직인다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  await expect(page.getByText('도면을 열었어요')).toBeVisible()
  await page.getByRole('button', { name: '배치 전환' }).click()
  await page.getByRole('button', { name: '모형' }).click()
  await expect(page.getByText(/배치 \d/)).toBeVisible()

  const before = await readScreen(page)
  await dragMouse(page)
  const after = await readScreen(page)
  expect(after.left - before.left).toBeCloseTo(DRAG.x, -1)
  expect(after.top - before.top).toBeCloseTo(DRAG.y, -1)
})

test('측정 중에 끌면 도면만 움직이고 점은 눌렀을 때만 찍힌다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await expect(page.getByText('도면을 열었어요')).toBeVisible()
  const measureButton = page.getByRole('button', { name: '거리 측정' })
  await measureButton.click()
  await expect(measureButton).toBeDisabled()

  const before = await readScreen(page)
  await dragMouse(page)
  const after = await readScreen(page)
  expect(after.left - before.left).toBeCloseTo(DRAG.x, -1)

  await page.mouse.click(400, 300)
  await expect(measureButton).toBeDisabled()
  await page.mouse.click(700, 400)
  await expect(measureButton).toBeEnabled()
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  type TouchPoint = { x: number; y: number }

  async function createTouch(page: Page) {
    const client = await page.context().newCDPSession(page)
    return (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: TouchPoint[]) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints })
  }

  test('누르고 있다가 끌어도 도면이 움직인다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await expect(page.getByText('도면을 열었어요')).toBeVisible()
    const before = await readScreen(page)

    const touch = await createTouch(page)
    await touch('touchStart', { x: 200, y: 400 })
    // 엔진이 길게 누른 것으로 보는 0.5초보다 긴 시간
    await page.waitForTimeout(800)
    await touch('touchMove', { x: 200 + DRAG.x / 2, y: 400 + DRAG.y / 2 })
    await touch('touchMove', { x: 200 + DRAG.x, y: 400 + DRAG.y })
    await touch('touchEnd')

    const after = await readScreen(page)
    expect(after.left - before.left).toBeCloseTo(DRAG.x, -1)
    expect(after.top - before.top).toBeCloseTo(DRAG.y, -1)
  })

  test('두 손가락을 절반으로 오므리면 도면도 절반으로 줄어든다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await expect(page.getByText('도면을 열었어요')).toBeVisible()
    const before = await readScreen(page)

    const touch = await createTouch(page)
    const center = 200
    await touch('touchStart', { x: center - 100, y: 400 }, { x: center + 100, y: 400 })
    await touch('touchMove', { x: center - 75, y: 400 }, { x: center + 75, y: 400 })
    await touch('touchMove', { x: center - 50, y: 400 }, { x: center + 50, y: 400 })
    await touch('touchEnd')

    const after = await readScreen(page)
    expect(center - after.left).toBeCloseTo((center - before.left) / 2, -1)
  })
})
