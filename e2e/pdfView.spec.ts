import { chooseBackup, getImportButton, readLibrary, saveBackup } from './backup.ts'
import { A4, createPdf, FRAME_MARGIN, THREE_PAGES, TURNED_A3, WIDE_A1 } from './pdfFile.ts'
import {
  expect,
  expectFittedPage,
  expectPage,
  hasMarkInMiddle,
  openPdf,
  readPlace,
  readSharpness,
  test,
  waitForPage,
} from './pdfView.ts'
import { openSettings } from './settings.ts'

test('쪽마다 크기와 방향이 달라도 화면에 맞고, 첫 쪽과 끝 쪽에서는 넘기기가 꺼진다', async ({ page }) => {
  await openPdf(page, '평면도.pdf', THREE_PAGES)
  await expectPage(page, 1, 3)
  await expectFittedPage(page, A4.width / A4.height)
  const previous = page.getByRole('button', { name: '이전 쪽' }).locator('visible=true')
  const next = page.getByRole('button', { name: '다음 쪽' }).locator('visible=true')
  await expect(previous).toBeDisabled()

  await next.click()
  await expectPage(page, 2, 3)
  await expectFittedPage(page, WIDE_A1.width / WIDE_A1.height)
  await expect(previous).toBeEnabled()

  await page.keyboard.press('PageDown')
  await expectPage(page, 3, 3)
  await expectFittedPage(page, TURNED_A3.height / TURNED_A3.width)
  await expect(next).toBeDisabled()
  await page.keyboard.press('PageDown')
  await expectPage(page, 3, 3)

  await page.keyboard.press('PageUp')
  await expectPage(page, 2, 3)
})

test('확대를 멈추면 선이 다시 또렷해지고, F를 누르면 쪽 전체가 보인다', async ({ page }) => {
  await openPdf(page, '평면도.pdf', THREE_PAGES)
  await waitForPage(page)
  const { left, width, middle } = await readPlace(page)
  const line = left + (FRAME_MARGIN * width) / A4.width
  await page.mouse.move(line, middle.y)
  await page.mouse.wheel(0, -600)
  await expect(page.getByText('466%')).toBeVisible()
  await expect.poll(() => readSharpness(page, line, middle.y)).toBeGreaterThan(0.6)

  await page.mouse.down()
  await page.mouse.move(line + 40, middle.y + 30, { steps: 4 })
  await page.mouse.up()
  await expect.poll(() => readSharpness(page, line + 40, middle.y)).toBeGreaterThan(0.6)

  await page.keyboard.press('f')
  await expect(page.getByText('100%')).toBeVisible()
  await expectFittedPage(page, A4.width / A4.height)
})

test('모든 쪽에서 문자를 찾고, 결과로 옮기면 그 쪽의 글자가 화면 한가운데에 표시된다', async ({ page }) => {
  await openPdf(page, '평면도.pdf', THREE_PAGES)
  await waitForPage(page)
  await page.keyboard.press('Control+f')
  await page.keyboard.type('사무실')
  await expect(page.getByText('검색 결과 3개')).toBeVisible()
  const rows = page.getByRole('search').getByRole('listitem')
  await expect(rows.locator('mark')).toHaveText(['사무실', '사 무 실', '사무실'])
  await expect(rows.locator('button > span:nth-child(2)')).toHaveText(['1쪽', '2쪽', '3쪽'])

  await page.keyboard.press('Enter')
  await expect.poll(() => hasMarkInMiddle(page)).toBe(true)
  await page.keyboard.press('Enter')
  await expectPage(page, 2, 3)
  await expect(page.getByText('검색 결과 3개 중 2번째')).toBeVisible()
  await expect.poll(() => hasMarkInMiddle(page)).toBe(true)
  await rows.nth(2).getByRole('button').click()
  await expectPage(page, 3, 3)
  await expect.poll(() => hasMarkInMiddle(page)).toBe(true)

  await page.getByRole('searchbox', { name: 'PDF 안의 문자 검색' }).fill('없는 글자')
  await expect(page.getByText('그림이나 선으로 된 글자는 찾지 못해요.')).toBeVisible()
  expect(await hasMarkInMiddle(page)).toBe(false)
})

test('글자가 선으로 된 PDF에서는 찾을 수 없는 이유를 알린다', async ({ page }) => {
  await openPdf(page, '선만 있는 도면.pdf', createPdf([A4]))
  await waitForPage(page)
  await page.keyboard.press('Control+f')
  await page.keyboard.type('사무실')
  await expect(page.getByText('검색할 수 있는 글자가 없어요')).toBeVisible()
})

test('목록에 썸네일과 함께 남고, 백업을 빈 브라우저에서 가져와도 열린다', async ({ page, browser }) => {
  await openPdf(page, '평면도.pdf', THREE_PAGES)
  await waitForPage(page)
  const getRow = (shown = page) => shown.getByRole('link', { name: /평면도\.pdf/ })
  await expect
    .poll(() =>
      getRow()
        .locator('img')
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBe(240)
  await page.reload()
  await expectPage(page, 1, 3)

  await openSettings(page)
  const backup = await saveBackup(page)
  const context = await browser.newContext({ baseURL: new URL(page.url()).origin })
  const other = await context.newPage()
  await other.goto('/settings')
  await chooseBackup(other, backup)
  await getImportButton(other).click()
  await expect(other.getByText('도면 1개 추가')).toBeVisible()
  expect(await readLibrary(other)).toEqual(await readLibrary(page))
  await getRow(other).click()
  await expectPage(other, 1, 3)
  await context.close()
})
