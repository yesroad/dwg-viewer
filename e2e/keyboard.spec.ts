import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { download } from './export.ts'
import { tabTo, waitOpened } from './keyboard.ts'
import { getFolderRow, openFiles } from './library.ts'
import { getCorners, getGuide, getMeasured, getMeasureMenu, press, startMeasuring } from './measure.ts'
import { openFixture, readScreen, waitForDrawing } from './screen.ts'
import { getSettings, getSettingsLink } from './settings.ts'

test('키보드만으로 도면을 열고, 레이어를 끄고, 측정을 시작했다 취소하고, 이미지와 원본 파일을 저장한다', async ({
  page,
}) => {
  await page.goto('/')
  await tabTo(page, page.getByRole('button', { name: '파일 열기' }))
  const choosing = page.waitForEvent('filechooser')
  await page.keyboard.press('Enter')
  await (await choosing).setFiles('src/test/fixtures/texts.dxf')
  // 도면을 연 것은 화면에 보이지 않는 상태 알림으로 읽어 줌
  await expect(page.getByRole('status').filter({ hasText: '도면을 열었어요' })).toHaveCount(1)

  const { text: shownText } = await readScreen(page)
  await page.keyboard.press('l')
  await page.keyboard.type('문자')
  const textLayer = page.getByRole('checkbox', { name: '문자', exact: true })
  await tabTo(page, textLayer)
  await page.keyboard.press('Space')
  await expect(textLayer).not.toBeChecked()
  await expect.poll(async () => (await readScreen(page)).text).toBeLessThan(shownText)

  await page.keyboard.press('m')
  await expect(getMeasureMenu(page).getByRole('button', { name: /^거리/ })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(getGuide(page, '첫 번째 점을 누르세요.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(getGuide(page, '첫 번째 점을 누르세요.')).toHaveCount(0)

  const exportButton = page.getByRole('button', { name: '내보내기' }).locator('visible=true')
  const exportMenu = page.getByRole('dialog', { name: '내보내기' })
  await tabTo(page, exportButton)
  await page.keyboard.press('Enter')
  await waitOpened(exportMenu)
  await tabTo(page, page.getByRole('button', { name: '이미지 저장' }))
  const image = await download(page, () => page.keyboard.press('Enter'))
  expect(image.name).toBe('texts.png')
  await expect(page.getByRole('region', { name: '알림' })).toContainText('이미지를 저장했어요')
  await expect(exportMenu).toHaveCount(0)

  await tabTo(page, exportButton)
  await page.keyboard.press('Enter')
  await waitOpened(exportMenu)
  await tabTo(page, page.getByRole('button', { name: '원본 파일 저장' }))
  const original = await download(page, () => page.keyboard.press('Enter'))
  expect(original).toEqual({ name: 'texts.dxf', content: await readFile('src/test/fixtures/texts.dxf') })
})

test('재는 중에 Tab으로 취소에 가서 Enter를 누르면 끝내지 않고 취소한다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third] = await getCorners(page)
  await startMeasuring(page, '면적')
  await press(page, first)
  await press(page, second)
  await press(page, third)

  await tabTo(page, page.getByRole('button', { name: /^취소/ }).locator('visible=true'))
  await page.keyboard.press('Enter')
  await expect(getGuide(page, '첫 번째 점을 누르세요.')).toHaveCount(0)
  await expect(getMeasured(page)).toHaveCount(0)
})

test('키보드만으로 폴더를 만들어 도면을 옮기고, 그 폴더에 들어가 도면을 연다', async ({ page }) => {
  await page.goto('/')
  await openFiles(page, 'texts.dxf')
  await waitForDrawing(page)

  await tabTo(page, page.getByRole('button', { name: '새 폴더', exact: true }))
  await page.keyboard.press('Enter')
  await waitOpened(page.getByRole('dialog', { name: '새 폴더', exact: true }))
  await expect(page.getByRole('textbox', { name: '폴더 이름' })).toBeFocused()
  await page.keyboard.type('현장')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: '새 폴더', exact: true })).toHaveCount(0)

  await tabTo(page, page.getByRole('button', { name: 'texts.dxf 메뉴' }))
  await page.keyboard.press('Enter')
  await waitOpened(page.getByRole('dialog', { name: 'texts.dxf' }))
  await tabTo(page, page.getByRole('button', { name: '폴더로 이동' }))
  await page.keyboard.press('Enter')
  const moving = page.getByRole('dialog', { name: '이동할 위치' })
  await waitOpened(moving)
  await tabTo(page, moving.getByRole('button', { name: '현장' }))
  await page.keyboard.press('Enter')
  await expect(page.getByText('도면을 옮겼어요')).toBeVisible()
  await expect(moving).toHaveCount(0)

  await tabTo(page, getFolderRow(page, '현장'))
  await page.keyboard.press('Enter')
  await tabTo(page, page.getByRole('link', { name: /texts\.dxf/ }))
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/viewer\/.+\?folder=/)
  await expect(page.getByRole('heading', { name: 'texts.dxf' })).toBeVisible()
})

test('키보드만으로 도움말과 설정을 열고 닫으면 포커스가 누른 자리로 돌아온다', async ({ page }) => {
  await page.goto('/')
  const helpButton = page.getByRole('region', { name: '도면 목록' }).getByRole('button', { name: '도움말' })
  await tabTo(page, helpButton)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: '도움말', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(helpButton).toBeFocused()

  await tabTo(page, getSettingsLink(page))
  await page.keyboard.press('Enter')
  await expect(getSettings(page)).toBeVisible()
  await tabTo(page, getSettings(page).getByRole('button', { name: '뒤로' }))
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/')
})
