import { expect, test } from '@playwright/test'
import { expectFilled, getCloseButton, getOpenButton, getTurnButton, openFullView } from './fullView.ts'
import { openFiles } from './library.ts'
import { getGuide, getMeasured, startMeasuringByTouch } from './measure.ts'
import { expectFitted, expectFrame, hasMeasureLine, openFixture, readFrame, waitForDrawing } from './screen.ts'
import { createTouch } from './touch.ts'

const TALL_LINES = [
  [0, 0, 300, 0],
  [300, 0, 300, 500],
  [300, 500, 0, 500],
  [0, 500, 0, 0],
]

// 폭 300, 높이 500의 테두리만 있는 도면
const TALL_DRAWING = [
  '0\nSECTION\n2\nENTITIES',
  ...TALL_LINES.map(([x1, y1, x2, y2]) => ['0\nLINE\n8\n0\n10', x1, 20, y1, 11, x2, 21, y2].join('\n')),
  '0\nENDSEC\n0\nEOF\n',
].join('\n')

test.describe('세로로 든 휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('가로로 긴 도면은 돌려서 채우고, 회전 버튼으로 되돌린다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    const before = await readFrame(page)
    await openFullView(page)
    await expectFilled(page)
    await expectFitted(page)
    const turned = await readFrame(page)
    expect(turned.bottom - turned.top).toBeGreaterThan((before.right - before.left) * 1.7)
    await expect(getTurnButton(page)).toHaveAttribute('aria-pressed', 'true')

    await getTurnButton(page).tap()
    await expect(getTurnButton(page)).toHaveAttribute('aria-pressed', 'false')
    await expectFitted(page)
    const upright = await readFrame(page)
    expect(upright.right - upright.left).toBeGreaterThan(upright.bottom - upright.top)

    await getCloseButton(page).tap()
    await expectFrame(page, before)
  })

  test('세로로 긴 도면은 돌리지 않고 채운다', async ({ page }) => {
    await page.goto('/')
    await openFiles(page, { name: '세로.dxf', content: TALL_DRAWING })
    await waitForDrawing(page)
    await openFullView(page)
    await expect(getTurnButton(page)).toHaveAttribute('aria-pressed', 'false')
    await expectFitted(page)
  })

  test('돌린 채로 끌면 도면이 손가락을 따라오고, 두 손가락 확대는 손가락 사이가 중심이다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    await openFullView(page)
    await expectFitted(page)
    const { left, top, right, bottom } = await readFrame(page)

    const touch = await createTouch(page)
    await touch('touchStart', { x: 200, y: 400 })
    await touch('touchMove', { x: 206, y: 425 })
    await touch('touchMove', { x: 212, y: 450 })
    await touch('touchEnd')
    const moved = { left: left + 12, top: top + 50, right: right + 12, bottom: bottom + 50 }
    await expectFrame(page, moved)

    const middle = { x: 150, y: 350 }
    await touch('touchStart', { x: middle.x - 100, y: middle.y }, { x: middle.x + 100, y: middle.y })
    await touch('touchMove', { x: middle.x - 75, y: middle.y }, { x: middle.x + 75, y: middle.y })
    await touch('touchMove', { x: middle.x - 50, y: middle.y }, { x: middle.x + 50, y: middle.y })
    await touch('touchEnd')
    await expectFrame(page, {
      left: (moved.left + middle.x) / 2,
      top: (moved.top + middle.y) / 2,
      right: (moved.right + middle.x) / 2,
      bottom: (moved.bottom + middle.y) / 2,
    })

    await page.getByRole('button', { name: '전체 보기' }).tap()
    await expectFrame(page, { left, top, right, bottom })
  })

  test('휴대폰을 가로로 들면 도면을 더 돌리지 않는다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    await openFullView(page)
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(getTurnButton(page)).toHaveCount(0)
    await expectFitted(page)
    const { left, top, right, bottom } = await readFrame(page)
    expect(right - left).toBeGreaterThan(bottom - top)

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(getTurnButton(page)).toHaveAttribute('aria-pressed', 'true')
  })

  test.describe('거리를 잰 도면', () => {
    // 도면의 왼쪽 위에서 오른쪽 아래까지 재고 바로 도면만 봄
    test.beforeEach(async ({ page }) => {
      await openFixture(page, 'texts.dxf')
      const { left, top, right, bottom } = await readFrame(page)
      await startMeasuringByTouch(page, '거리')
      await page.touchscreen.tap(left, top)
      await expect(getGuide(page, '두 번째 점을 누르세요.')).toBeVisible()
      await page.touchscreen.tap(right, bottom)
      await openFullView(page)
      await expectFitted(page)
    })

    test('돌려도 측정선이 끝까지 보인다', async ({ page }) => {
      const { left, top, right, bottom } = await readFrame(page)
      await expect.poll(() => hasMeasureLine(page, right, top)).toBe(true)
      expect(await hasMeasureLine(page, left, bottom)).toBe(true)
    })

    test('측정값 위에서 끌어도 도면이 움직인다', async ({ page }) => {
      const { left, top, right, bottom } = await readFrame(page)
      const pill = (await getMeasured(page).boundingBox())!
      const from = { x: pill.x + pill.width / 2, y: pill.y + pill.height / 2 }

      const touch = await createTouch(page)
      await touch('touchStart', from)
      await touch('touchMove', { x: from.x + 5, y: from.y + 20 })
      await touch('touchMove', { x: from.x + 10, y: from.y + 40 })
      await touch('touchEnd')
      await expectFrame(page, { left: left + 10, top: top + 40, right: right + 10, bottom: bottom + 40 })
    })
  })

  test.describe('전체 화면 기능이 없는 브라우저', () => {
    test.beforeEach(({ page }) =>
      page.addInitScript(() => {
        Reflect.deleteProperty(Document.prototype, 'fullscreenEnabled')
        Reflect.deleteProperty(Document.prototype, 'fullscreenElement')
        Reflect.deleteProperty(Element.prototype, 'requestFullscreen')
      }),
    )

    test('창 안을 채운다', async ({ page }) => {
      await openFixture(page, 'basic.dxf')
      const before = await readFrame(page)
      await openFullView(page)
      await expectFilled(page)
      await expectFitted(page)
      await getCloseButton(page).tap()
      await expectFrame(page, before)
    })

    test('돌려 보다가 뒤로 가면 목록으로 나오고, 다시 열면 막대가 보인다', async ({ page }) => {
      const errors: Error[] = []
      page.on('pageerror', (error) => errors.push(error))
      await openFixture(page, 'basic.dxf')
      await openFullView(page)
      await page.goBack()
      await page.getByRole('link', { name: /basic\.dxf/ }).tap()
      await waitForDrawing(page)
      await expect(getOpenButton(page)).toBeVisible()
      expect(errors).toEqual([])
    })
  })
})
