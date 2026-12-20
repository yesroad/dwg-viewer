import { expect, test, type Page } from '@playwright/test'
import { closeWithEscape } from './keyboard.ts'
import { addFolder, openFiles } from './library.ts'
import {
  getCorners,
  getGuide,
  getMeasured,
  getMeasureMenu,
  press,
  startMeasuring,
  startMeasuringByTouch,
} from './measure.ts'
import { waitForDrawing } from './screen.ts'
import { getSettings, getSettingsLink } from './settings.ts'

// 이름 없이 역할만 읽히는 조작 요소. 화면 읽기 프로그램이 "버튼"이라고만 읽는 것
const UNNAMED =
  /^\s*- (button|link|checkbox|textbox|searchbox|combobox|tab|switch|menuitem|radio|slider|spinbutton)(?: \[[^\]]*\])*:?$/gm

async function findUnnamed(page: Page) {
  return Array.from((await page.locator('body').ariaSnapshot()).matchAll(UNNAMED), ([line]) => line)
}

test('PC의 목록, 뷰어, 메뉴, 설정, 도움말에서 버튼과 입력 칸에 모두 이름이 있다', async ({ page }) => {
  await page.goto('/')
  await addFolder(page, '현장')
  await openFiles(page, 'texts.dxf')
  await waitForDrawing(page)
  const found = await findUnnamed(page)

  await page.getByRole('button', { name: '내보내기' }).locator('visible=true').click()
  found.push(...(await findUnnamed(page)))
  await closeWithEscape(page, page.getByRole('dialog', { name: '내보내기' }))
  await page.keyboard.press('m')
  found.push(...(await findUnnamed(page)))
  await closeWithEscape(page, getMeasureMenu(page))
  await page.getByRole('button', { name: 'texts.dxf 메뉴' }).click()
  found.push(...(await findUnnamed(page)))
  await closeWithEscape(page, page.getByRole('dialog', { name: 'texts.dxf' }))
  await page.locator('main').getByRole('button', { name: '도움말' }).locator('visible=true').click()
  found.push(...(await findUnnamed(page)))
  await closeWithEscape(page, page.getByRole('dialog', { name: '도면 보기', exact: true }))

  await page.getByRole('button', { name: '도면만 보기', exact: true }).click()
  found.push(...(await findUnnamed(page)))
  await page.getByRole('button', { name: '도면만 보기 끝내기' }).click()
  const [from, , to] = await getCorners(page)
  await startMeasuring(page, '거리')
  found.push(...(await findUnnamed(page)))
  await press(page, from)
  await press(page, to)
  await expect(getMeasured(page)).toBeVisible()
  found.push(...(await findUnnamed(page)))

  await getSettingsLink(page).click()
  await expect(getSettings(page)).toBeVisible()
  found.push(...(await findUnnamed(page)))

  expect(found).toEqual([])
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('목록, 뷰어, 메뉴, 시트, 설정에서 버튼과 입력 칸에 모두 이름이 있다', async ({ page }) => {
    await page.goto('/')
    await addFolder(page, '현장')
    const found = await findUnnamed(page)
    await openFiles(page, 'texts.dxf')
    await waitForDrawing(page)
    found.push(...(await findUnnamed(page)))

    await page.getByRole('button', { name: '도면만 보기', exact: true }).tap()
    found.push(...(await findUnnamed(page)))
    await page.getByRole('button', { name: '도면만 보기 끝내기' }).tap()
    await startMeasuringByTouch(page, '거리')
    found.push(...(await findUnnamed(page)))
    await page.getByRole('button', { name: /^취소/ }).locator('visible=true').tap()
    await expect(getGuide(page, '첫 번째 점을 누르세요.')).toHaveCount(0)

    await page.getByRole('button', { name: '더 보기' }).tap()
    found.push(...(await findUnnamed(page)))
    await closeWithEscape(page, page.getByRole('menu'))
    await page.getByRole('button', { name: '레이어' }).tap()
    found.push(...(await findUnnamed(page)))
    await closeWithEscape(page, page.getByRole('dialog', { name: '레이어' }))
    await page.getByRole('button', { name: '내보내기' }).tap()
    found.push(...(await findUnnamed(page)))
    await closeWithEscape(page, page.getByRole('dialog', { name: '내보내기' }))
    await page.getByRole('button', { name: '도면 목록' }).tap()
    await page.getByRole('button', { name: 'texts.dxf 메뉴' }).tap()
    found.push(...(await findUnnamed(page)))
    await closeWithEscape(page, page.getByRole('dialog', { name: 'texts.dxf' }))
    await getSettingsLink(page).tap()
    await expect(getSettings(page)).toBeVisible()
    found.push(...(await findUnnamed(page)))

    expect(found).toEqual([])
  })
})
