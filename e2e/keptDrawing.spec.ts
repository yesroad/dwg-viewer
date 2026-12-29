import { expect, test, type Page } from '@playwright/test'
import { addFolder, enterFolder, openFiles, openRowMenu } from './library.ts'
import { drawMarks, getSpot, readMarkupCount } from './markup.ts'
import { getGuide, getMeasured, startMeasuring, startMeasuringByTouch } from './measure.ts'
import { openFixture, readScreen, selectBackground, waitForDrawing, zoomIn } from './screen.ts'
import { goBack, openSettings } from './settings.ts'
import { createTouch } from './touch.ts'

const getZoom = (page: Page, text: string | RegExp) => page.getByText(text, { exact: true })

async function confirmRemoval(page: Page) {
  const dialog = page.getByRole('alertdialog')
  await dialog.getByRole('button', { name: '삭제' }).click()
  await expect(dialog).toHaveCount(0)
}

test('도면을 떠났다 돌아오면 보던 자리와 배경 그대로이고, 재던 것은 취소되고 저장한 마크업과 측정이 보인다', async ({
  page,
}) => {
  await openFixture(page, 'texts.dxf')
  await drawMarks(page)
  const measured = (await getMeasured(page).textContent()) ?? ''
  await selectBackground(page, '흑백')
  await zoomIn(page)
  const zoom = (await getZoom(page, /^\d+%$/).textContent()) ?? ''
  const screen = await readScreen(page)
  const spot = (await getSpot(page))(0.5, 0.5)
  await startMeasuring(page, '거리')
  await page.mouse.click(spot.x, spot.y)
  await expect(getGuide(page, '두 번째 점을 누르세요.')).toBeVisible()

  await openSettings(page)
  await goBack(page)
  await expect(getZoom(page, zoom)).toBeVisible()
  await expect(getGuide(page, '두 번째 점을 누르세요.')).toHaveCount(0)
  await expect(getMeasured(page)).toHaveText(measured)
  expect(await readMarkupCount(page)).toBe(1)
  await expect.poll(() => readScreen(page)).toEqual(screen)
})

test('보던 도면이나 떠난 도면이 든 폴더를 지웠다가 다시 넣으면 처음 여는 모습으로 열린다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await zoomIn(page)
  await openRowMenu(page, 'basic.dxf', '목록에서 삭제')
  await confirmRemoval(page)
  await addFolder(page, '마산')
  await enterFolder(page, '마산')
  await openFiles(page, 'basic.dxf')
  await waitForDrawing(page)
  await expect(getZoom(page, '100%')).toBeVisible()

  await zoomIn(page)
  await page.getByRole('button', { name: '상위 폴더' }).click()
  await openSettings(page)
  await openRowMenu(page, '마산 폴더', '삭제 안의 폴더와 도면도 함께')
  await confirmRemoval(page)
  await goBack(page)
  await openFiles(page, 'basic.dxf')
  await waitForDrawing(page)
  await expect(getZoom(page, '100%')).toBeVisible()
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('점을 찍는 중에 떠났다 돌아오면, 도면을 다시 그리기 전에도 보던 그림이 보인다', async ({ page }) => {
    await openFixture(page, 'paper.dxf')
    const { line, text } = await readScreen(page)
    await startMeasuringByTouch(page, '거리')
    const touch = await createTouch(page)
    await touch('touchStart', { x: 200, y: 400 })
    // 엔진이 길게 누른 것으로 보고 돋보기를 띄우는 0.5초보다 긴 시간
    await page.waitForTimeout(700)
    await touch('touchEnd')
    await expect(getGuide(page, '두 번째 점을 누르세요.')).toBeVisible()

    await page.goBack()
    // 큰 도면은 다시 그리는 데 몇 초가 걸리므로, 아직 그리지 않은 때를 흉내
    await page.evaluate(() => {
      globalThis.requestAnimationFrame = () => 0
    })
    await page.getByRole('link', { name: 'paper.dxf' }).click()
    await waitForDrawing(page)
    expect(await readScreen(page)).toMatchObject({ line, text })
  })
})
