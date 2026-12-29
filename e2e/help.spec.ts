import { devices, expect, test, type Page } from '@playwright/test'
import { getMeasureButton, getMeasureMenu } from './measure.ts'
import { openFixture } from './screen.ts'
import { getSettings, openSettings } from './settings.ts'

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }

const PHONES = [
  {
    name: '안드로이드',
    userAgent: devices['Pixel 7'].userAgent,
    navigatorValues: {},
    received: '홈 화면에 추가하면 다른 앱의 공유 메뉴에서 바로 열 수 있어요.',
    install: '브라우저의 메뉴를 여세요.',
    others: /아이폰|사파리|파일 앱|끌어다/,
  },
  {
    name: '아이폰',
    userAgent: devices['iPhone 15'].userAgent,
    // 테스트는 크롬으로 돌아 아이폰에만 있는 값을 따로 넣음
    navigatorValues: { standalone: false },
    received: '파일 앱에 저장한 뒤 파일 열기로 열어요.',
    install: '사파리의 공유 버튼을 누르세요. 안 보이면 ⋯ 안에 있어요.',
    others: /안드로이드|크롬|공유 메뉴|끌어다|앱 설치/,
  },
]

const getHelpButton = (page: Page) => page.getByRole('button', { name: '도움말' }).locator('visible=true')
const getHelp = (page: Page, title: string) => page.getByRole('dialog', { name: title, exact: true })

test('화면마다 그 화면의 주제가 열리고, 전체 도움말에서 다른 주제로 넘어가며, 다시 열면 처음 주제로 돌아온다', async ({
  page,
}) => {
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
  // 누른 행이 사라진 뒤에도 키보드로 이어서 읽을 자리
  await expect(help.getByRole('region', { name: '내보내기와 인쇄' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(help).toHaveCount(0)
  await expect(viewerHelp).toBeFocused()

  await viewerHelp.click()
  await expect(help).toHaveAccessibleName('도면 보기')
  await page.keyboard.press('Escape')
  await expect(help).toHaveCount(0)

  await openSettings(page)
  await page.getByRole('region', { name: '설정' }).locator('header').getByRole('button', { name: '도움말' }).click()
  await expect(help).toHaveAccessibleName('알아둘 것')
  await page.keyboard.press('Escape')
  await expect(help).toHaveCount(0)

  await page.getByRole('region', { name: '도면 목록' }).getByRole('button', { name: '도움말' }).click()
  await expect(help).toHaveAccessibleName('도움말')
})

for (const { name, userAgent, navigatorValues, received, install, others } of PHONES) {
  test.describe(name, () => {
    test.use({ ...PHONE, userAgent })

    test('그 기기의 도움말과 설치 안내만 나온다', async ({ page }) => {
      await page.addInitScript((values) => Object.assign(navigator, values), navigatorValues)
      await page.goto('/settings')
      await getHelpButton(page).tap()
      const help = page.getByRole('dialog')
      await help.getByRole('button', { name: '전체 도움말' }).tap()
      await help.getByRole('button', { name: /^시작하기/ }).tap()
      await expect(help).toContainText(received)
      await expect(help).not.toContainText(others)
      await help.getByRole('button', { name: '닫기' }).tap()
      await expect(help).toHaveCount(0)

      await expect(getSettings(page)).not.toContainText(others)
      await getSettings(page)
        .getByRole('button', { name: /^홈 화면에 추가/ })
        .tap()
      const guide = getHelp(page, '홈 화면에 추가')
      await expect(guide.getByRole('listitem').first()).toHaveText(install)
      await expect(guide).not.toContainText(others)
    })
  })
}

test.describe('휴대폰', () => {
  test.use(PHONE)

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
