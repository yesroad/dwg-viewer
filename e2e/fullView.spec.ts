import { expect, test } from '@playwright/test'
import { expectFilled, getCloseButton, getOpenButton, getTurnButton, openFullView } from './fullView.ts'
import { expectFitted, expectFrame, openFixture, readFrame } from './screen.ts'

test('버튼을 누르면 막대와 목록이 사라지고 도면이 창을 꽉 채우며, Esc로 돌아온다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await openFullView(page)
  await expectFilled(page)
  await expectFitted(page)
  await expect(page.getByRole('button')).toHaveCount(2)
  await expect(page.getByRole('link')).toHaveCount(0)
  expect(await page.evaluate(() => document.fullscreenElement !== null)).toBe(true)

  await page.keyboard.press('Escape')
  await expect(getOpenButton(page)).toBeFocused()
  expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(true)
  await expect(page.getByText('100%')).toBeVisible()
  await expectFitted(page)
})

test('브라우저가 전체 화면을 먼저 풀어도 원래 화면으로 돌아온다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await openFullView(page)
  await page.evaluate(() => document.exitFullscreen())
  await expect(getCloseButton(page)).toHaveCount(0)
  await expect(getOpenButton(page)).toBeVisible()
})

test('확대해 보던 자리와 배율은 그대로 둔다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await page.keyboard.press('Control+f')
  await page.keyboard.type('사무실')
  await page.keyboard.press('Enter')
  await expect(page.getByText('검색 결과 7개 중 1번째')).toBeVisible()
  await expect.poll(async () => (await readFrame(page)).right - (await readFrame(page)).left).toBeLessThan(140)
  const text = await readFrame(page)

  await openFullView(page)
  const width = text.right - text.left
  const height = text.bottom - text.top
  await expectFrame(page, {
    left: 640 - width / 2,
    top: 360 - height / 2,
    right: 640 + width / 2,
    bottom: 360 + height / 2,
  })
})

test('도면만 보는 동안에는 숨은 버튼에 포커스가 가지 않는다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await openFullView(page)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: '전체 보기' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(page.locator(':focus:not([data-full-view] *)')).toHaveCount(0)
})

test('측정하는 동안에는 열 수 없다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await page.getByRole('button', { name: '측정' }).click()
  await expect(getOpenButton(page)).toBeDisabled()
  await expect(page.locator('.ml-floating-input input').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(getOpenButton(page)).toBeEnabled()
})

test.describe('세로로 세운 모니터', () => {
  test.use({ viewport: { width: 1100, height: 1300 } })

  test('열어 둔 서랍을 닫고 채우며, 단축키로 다시 열리지 않는다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await page.keyboard.press('l')
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await getOpenButton(page).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.keyboard.press('l')
    await page.keyboard.press('Control+f')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('마우스를 쓰는 화면에서는 도면을 돌리지 않는다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    await openFullView(page)
    await expect(getTurnButton(page)).toHaveCount(0)
    await expectFitted(page)
    const { left, top, right, bottom } = await readFrame(page)
    expect(right - left).toBeGreaterThan(bottom - top)
  })
})
