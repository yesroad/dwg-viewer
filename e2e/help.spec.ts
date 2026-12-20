import { expect, test, type Page } from '@playwright/test'
import { getCorners, getMeasureButton, getMeasureMenu, press, startMeasuring } from './measure.ts'
import { openFixture } from './screen.ts'
import { openSettings } from './settings.ts'

const getHelpButton = (page: Page) => page.getByRole('button', { name: '도움말' }).locator('visible=true')
const getHelp = (page: Page, title: string) => page.getByRole('dialog', { name: title, exact: true })

test('화면마다 그 화면의 주제가 열리고, 전체 도움말에서 다른 주제로 넘어간다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  const viewerHelp = page.locator('main').getByRole('button', { name: '도움말' }).locator('visible=true')
  await viewerHelp.click()
  const help = page.getByRole('dialog')
  await expect(help).toHaveAccessibleName('도면 보기')
  await expect(help.getByText('휠로 확대하고 끌어서 옮겨요.')).toBeVisible()

  await help.getByRole('button', { name: '전체 도움말' }).click()
  await expect(help).toHaveAccessibleName('도움말')
  await help.getByRole('button', { name: /^내보내기와 인쇄/ }).click()
  await expect(help).toHaveAccessibleName('내보내기와 인쇄')
  await page.keyboard.press('Escape')
  await expect(help).toHaveCount(0)
  await expect(viewerHelp).toBeFocused()

  await openSettings(page)
  await page.getByRole('region', { name: '설정' }).locator('header').getByRole('button', { name: '도움말' }).click()
  await expect(help).toHaveAccessibleName('알아둘 것')
  await page.keyboard.press('Escape')
  await expect(help).toHaveCount(0)

  await page.getByRole('region', { name: '도면 목록' }).getByRole('button', { name: '도움말' }).click()
  await expect(help).toHaveAccessibleName('도움말')
})

test('재는 동안에는 도움말을 열 수 없다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [from, to] = await getCorners(page)
  const help = page.locator('main').getByRole('button', { name: '도움말' }).locator('visible=true')
  await startMeasuring(page, '거리')
  await expect(help).toBeDisabled()
  await press(page, from)
  await press(page, to)
  await expect(help).toBeEnabled()
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('시트로 열리고 손가락으로 쓰는 방법을 알린다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await getHelpButton(page).tap()
    const help = getHelp(page, '도면 보기')
    await expect(help).toHaveAttribute('data-slot', 'drawer-popup')
    await expect(help.getByText('두 손가락으로 확대하고 한 손가락으로 옮겨요.')).toBeVisible()
    await expect(help.getByText('휠로 확대하고 끌어서 옮겨요.')).toBeHidden()
    await help.getByRole('button', { name: '닫기' }).tap()
    await expect(help).toHaveCount(0)
  })

  test('낱말 설명은 시트 위에 뜨고, 시트를 누르면 설명만 닫힌다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await getMeasureButton(page).tap()
    const menu = getMeasureMenu(page)
    const snap = menu.getByRole('checkbox', { name: '객체 스냅' })
    await menu.getByRole('button', { name: '객체 스냅 설명' }).tap()
    const tip = getHelp(page, '객체 스냅')
    await expect(tip).toContainText('끝점, 교차점, 중간점에 붙는 기능이에요.')
    await expect(snap).toBeChecked()

    await menu.getByRole('heading', { name: '측정' }).tap()
    await expect(tip).toHaveCount(0)
    await expect(menu).toBeVisible()
  })
})
