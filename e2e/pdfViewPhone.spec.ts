import { getCloseButton, getTurnButton, openFullView } from './fullView.ts'
import { THREE_PAGES, WIDE_A1 } from './pdfFile.ts'
import { expect, expectPage, hasMarkInMiddle, openPdf, readPlace, test, waitForPage } from './pdfView.ts'
import { createTouch } from './touch.ts'

test.describe('세로로 든 휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('두 손가락으로 벌린 자리를 중심으로 커지고, 시트에서 고른 글자로 옮겨 간다', async ({ page }) => {
    await openPdf(page, '평면도.pdf', THREE_PAGES)
    await waitForPage(page)
    const before = await readPlace(page)
    const { x, y } = before.middle
    const touch = await createTouch(page)
    await touch('touchStart', { x: x - 40, y }, { x: x + 40, y })
    await touch('touchMove', { x: x - 80, y }, { x: x + 80, y })
    await touch('touchMove', { x: x - 120, y }, { x: x + 120, y })
    await touch('touchEnd')
    const zoomed = await readPlace(page)
    expect(zoomed.width / before.width).toBeCloseTo(3, 1)
    expect(zoomed.left - x).toBeCloseTo((before.left - x) * 3, 0)

    await page.getByRole('button', { name: '검색', exact: true }).tap()
    await page.getByRole('searchbox', { name: 'PDF 안의 문자 검색' }).fill('화장실')
    await page.getByRole('search').getByRole('listitem').getByRole('button').tap()
    await expectPage(page, 2, 3)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect.poll(() => hasMarkInMiddle(page)).toBe(true)
  })

  test('도면만 보기에서 가로로 긴 쪽을 돌려 채우고, 손가락을 따라 움직이고, 쪽을 넘긴다', async ({ page }) => {
    await openPdf(page, '평면도.pdf', THREE_PAGES)
    await page.getByRole('button', { name: '다음 쪽' }).locator('visible=true').tap()
    await expectPage(page, 2, 3)
    await openFullView(page)
    await expect(getTurnButton(page)).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(async () => (await readPlace(page)).filled).toBeCloseTo(1, 2)
    await waitForPage(page)
    expect((await readPlace(page)).ratio).toBeCloseTo(WIDE_A1.height / WIDE_A1.width, 1)

    const { x, y } = (await readPlace(page)).middle
    const touch = await createTouch(page)
    await touch('touchStart', { x: x - 40, y }, { x: x + 40, y })
    await touch('touchMove', { x: x - 80, y }, { x: x + 80, y })
    await touch('touchEnd')
    const before = await readPlace(page)
    await touch('touchStart', { x, y })
    await touch('touchMove', { x: x + 10, y: y + 25 })
    await touch('touchMove', { x: x + 20, y: y + 50 })
    await touch('touchEnd')
    const moved = await readPlace(page)
    expect(moved.left - before.left).toBeCloseTo(20, 0)
    expect(moved.top - before.top).toBeCloseTo(50, 0)

    await page.getByRole('button', { name: '다음 쪽' }).tap()
    await expectPage(page, 3, 3)
    await getCloseButton(page).tap()
    await expect(getCloseButton(page)).toHaveCount(0)
    await expect.poll(async () => (await readPlace(page)).filled).toBeCloseTo(1, 2)
  })
})
