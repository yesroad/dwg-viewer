import { expect, test } from '@playwright/test'
import { getGuide } from './measure.ts'
import { openFixture } from './screen.ts'

// 엔진의 입력 패널
const PANEL = '.ml-mobile-cmd'

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

test('휴대폰에서는 엔진의 패널에 문자를 쓰고, 취소하면 남지 않는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const tools = page.getByRole('toolbar', { name: '도면 도구' })
  const sheet = page.getByRole('dialog', { name: '마크업' })
  const startText = async () => {
    await tools.getByRole('button', { name: '마크업' }).tap()
    await sheet.getByRole('button', { name: '문자', exact: true }).tap()
    await expect(sheet).toHaveCount(0)
  }

  await startText()
  const tutorial = page.getByRole('dialog', { name: '점을 정확하게 찍으려면' })
  await tutorial.getByRole('button', { name: '확인' }).tap()
  await expect(tools).toBeHidden()
  await expect(getGuide(page, '문자를 넣을 곳을 누르세요.')).toBeVisible()
  await page.touchscreen.tap(150, 450)
  await expect(getGuide(page, '문자를 입력하세요.')).toBeVisible()
  // 16px보다 작으면 아이폰이 화면을 확대해 확인 버튼이 화면 밖으로 밀리는 문제
  await expect(page.locator(PANEL).getByRole('textbox')).toHaveCSS('font-size', '16px')
  await page.locator(PANEL).getByRole('textbox').fill('누수 확인')
  await page.locator(PANEL).getByRole('button', { name: '확인' }).tap()
  await expect(page.getByText('누수 확인', { exact: true })).toBeVisible()
  await expect(tools).toBeVisible()

  await startText()
  await page.touchscreen.tap(200, 600)
  await page.locator(PANEL).getByRole('button', { name: '취소' }).tap()
  await expect(tools).toBeVisible()
  await expect(page.getByText('Note')).toHaveCount(0)
  await tools.getByRole('button', { name: '마크업' }).tap()
  await expect(sheet.getByText(/^마크업 표시/)).toHaveText(/1$/)
})
