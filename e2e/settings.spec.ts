import { devices, expect, test } from '@playwright/test'
import { readAppId } from './androidApp.ts'
import { addFolder, enterFolder, getFolderRow, openFiles } from './library.ts'
import { getMeasureButton, getMeasureMenu } from './measure.ts'
import { openFixture, readScreen, waitForDrawing } from './screen.ts'
import { getSettings, getSettingsLink, getUnit, goBack, openSettings } from './settings.ts'

test('도면을 보다가 설정을 열고 뒤로 누르면 보던 도면으로 돌아온다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  const drawingUrl = page.url()
  const drawing = await readScreen(page)
  await openSettings(page)
  await expect(page).toHaveURL('/settings')

  await goBack(page)
  await expect(page).toHaveURL(drawingUrl)
  await expect.poll(() => readScreen(page)).toEqual(drawing)
})

test('주소로 바로 들어온 설정에서는 설정을 또 눌러도 뒤로가 도면 목록으로 간다', async ({ page }) => {
  await page.goto('/settings')
  await getSettingsLink(page).click()
  await goBack(page)
  await expect(page).toHaveURL('/')
})

test('정해 둔 단위는 남아서 다음에 여는 도면부터 쓰이고, 측정 메뉴에서 바꾼 단위는 그 도면에만 쓰인다', async ({
  page,
}) => {
  await page.goto('/settings')
  await expect(getUnit(page, 'mm')).toHaveAttribute('aria-pressed', 'true')
  await getUnit(page, 'm').click()
  await expect(getUnit(page, 'm')).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(getUnit(page, 'm')).toHaveAttribute('aria-pressed', 'true')

  await openFixture(page, 'basic.dxf')
  await getMeasureButton(page).click()
  await expect(getMeasureMenu(page)).toContainText('도면의 숫자 1을 1 m로 보고 계산해요.')
  await getMeasureMenu(page).getByRole('button', { name: 'cm', exact: true }).click()
  await expect(getMeasureMenu(page)).toContainText('도면의 숫자 1을 1 cm로 보고 계산해요.')
  await page.keyboard.press('Escape')

  await openSettings(page)
  await expect(getUnit(page, 'm')).toHaveAttribute('aria-pressed', 'true')
})

test('전체 삭제는 한 번 더 묻고, 도면과 폴더만 지우고 설정은 남긴다', async ({ page }) => {
  await page.goto('/')
  await addFolder(page, '마산')
  await enterFolder(page, '마산')
  await openFiles(page, 'basic.dxf')
  await waitForDrawing(page)
  await openSettings(page)
  await getUnit(page, 'cm').click()
  await expect(getSettings(page)).toContainText(/1개, \d+ KB/)
  await expect(getSettings(page)).toContainText(/약 [\d.]+ [GM]B 더 저장할 수 있어요/)

  const clearRow = getSettings(page).getByRole('button', { name: '저장된 도면 전체 삭제' })
  const dialog = page.getByRole('alertdialog', { name: '저장된 도면을 모두 삭제할까요?' })
  await clearRow.click()
  await expect(dialog).toContainText('폴더 1개, 도면 1개를 이 기기에서 지워요. 원본 파일은 그대로예요.')
  await dialog.getByRole('button', { name: '취소' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('link', { name: /basic\.dxf/ })).toBeVisible()

  await clearRow.click()
  await dialog.getByRole('button', { name: '전체 삭제' }).click()
  await expect(page.getByText('저장된 도면을 모두 삭제했어요')).toBeVisible()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
  await expect(getFolderRow(page, '마산')).toHaveCount(0)
  await expect(getSettings(page)).toContainText('0개, 0 KB')
  await expect(clearRow).toBeDisabled()
  await expect(getUnit(page, 'cm')).toHaveAttribute('aria-pressed', 'true')

  // 온 길에는 지운 도면이 있어 목록으로 이동
  await goBack(page)
  await expect(page).toHaveURL('/')
})

test('앱 설치는 브라우저가 준 설치 창을 열고, 없으면 설치하는 순서를 알린다', async ({ page }) => {
  await page.goto('/settings')
  const isBannerAllowed = await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    const prompted = { prompt: () => document.body.setAttribute('data-install-prompt', 'opened') }
    return window.dispatchEvent(Object.assign(event, prompted))
  })
  expect(isBannerAllowed).toBe(false)
  const installRow = getSettings(page).getByRole('button', { name: /^앱 설치/ })
  const guide = page.getByRole('dialog', { name: '앱 설치' })
  await installRow.click()
  await expect(page.locator('body')).toHaveAttribute('data-install-prompt', 'opened')
  await expect(guide).toHaveCount(0)

  await installRow.click()
  await expect(guide.getByRole('listitem').first()).toHaveText('크롬이나 엣지로 여세요.')
})

test.describe('안드로이드', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent: devices['Pixel 7'].userAgent,
  })

  test('내 파일에서 도면을 눌러 여는 앱의 설치 파일과 순서를 주고, 그 앱으로 열면 보이지 않는다', async ({ page }) => {
    const appRow = getSettings(page).getByRole('button', { name: /^안드로이드 앱 설치/ })
    await page.goto('/settings')
    await appRow.tap()
    const guide = page.getByRole('dialog', { name: '안드로이드 앱 설치' })
    await expect(guide.getByRole('listitem')).toHaveCount(4)
    await expect(guide.getByRole('link', { name: '설치 파일 받기' })).toHaveAttribute('href', /\.apk$/)

    // 안드로이드 앱이 연 화면에서 크롬이 알려 주는 값. 새로 고치면 지워짐
    await page.addInitScript(
      (referrer) => {
        const [{ type }] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
        if (type === 'navigate') Object.defineProperty(document, 'referrer', { value: referrer })
      },
      `android-app://${await readAppId()}/`,
    )
    await page.goto('/settings')
    await page.reload()
    await expect(getSettings(page).getByRole('button', { name: '오픈소스 라이선스' })).toBeVisible()
    await expect(appRow).toHaveCount(0)
  })
})

test('설정에는 라이선스 목록이 있고, 빌드에는 앱에 든 부품과 그 안에 묶인 부품, 폰트의 전문이 함께 실린다', async ({
  page,
}) => {
  await page.goto('/settings')
  await getSettings(page).getByRole('button', { name: '오픈소스 라이선스' }).click()
  await expect(page.getByRole('dialog', { name: '오픈소스 라이선스' })).toContainText('LibreDWG(DWG 읽기)GPL-3.0')

  const fullText = await (await page.request.get('/licenses.txt')).text()
  const titles = [
    'GNU GENERAL PUBLIC LICENSE',
    '## react',
    '## three',
    '## pdf-lib',
    '## pako',
    '## fflate',
    '## Pretendard',
    '## Noto Sans KR',
  ]
  for (const title of titles) {
    expect(fullText).toContain(title)
  }
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('목록에서 열고 뒤로 누르면 보던 폴더로 돌아온다', async ({ page }) => {
    await page.goto('/')
    await addFolder(page, '마산')
    await enterFolder(page, '마산')
    await openSettings(page)
    await expect(page.getByRole('heading', { name: '단축키' })).toBeHidden()
    await expect(page.getByRole('button', { name: '파일 열기' })).toBeHidden()

    await goBack(page)
    await expect(page.getByRole('button', { name: '상위 폴더' })).toBeVisible()
  })
})
