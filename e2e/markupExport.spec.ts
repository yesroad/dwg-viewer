import { expect, test, type Page } from '@playwright/test'
import { download, openExportMenu, saveImage } from './export.ts'
import { countMarkColors, drawMarkup, getSpot } from './markup.ts'
import { getMeasured, startMeasuring } from './measure.ts'
import { openFixture, zoomIn } from './screen.ts'

declare global {
  interface Window {
    printCount: number
  }
}

// 인쇄 창이 실제로 뜨면 테스트가 멈추므로 부른 횟수만 셈
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.printCount = 0
    window.print = () => {
      window.printCount += 1
      window.dispatchEvent(new Event('afterprint'))
    }
  })
})

const getMarkChoice = (page: Page) => page.getByRole('checkbox', { name: '마크업, 측정 표시 포함' })

async function drawMarks(page: Page) {
  const at = await getSpot(page)
  await drawMarkup(page, '사각형', at(0.1, 0.1), at(0.3, 0.3))
  await startMeasuring(page, '거리')
  await page.mouse.click(at(0.1, 0.8).x, at(0.1, 0.8).y)
  await page.mouse.click(at(0.6, 0.8).x, at(0.6, 0.8).y)
  await expect(getMeasured(page)).toContainText('거리')
}

async function readPrintImage(page: Page) {
  const base64 = await page.locator('.print-area img').evaluate((image: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    canvas.getContext('2d')?.drawImage(image, 0, 0)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  return Buffer.from(base64, 'base64')
}

async function print(page: Page) {
  const count = await page.evaluate(() => window.printCount)
  await page.getByRole('button', { name: '인쇄', exact: true }).first().click()
  await expect.poll(() => page.evaluate(() => window.printCount)).toBe(count + 1)
  return countMarkColors(page, await readPrintImage(page))
}

test('마크업이나 측정이 있을 때만 넣을지 고르고, 넣으면 이미지에 같이 나온다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await openExportMenu(page)
  await expect(page.getByRole('dialog', { name: '내보내기' })).toBeVisible()
  await expect(getMarkChoice(page)).toHaveCount(0)
  await page.keyboard.press('Escape')

  await drawMarks(page)
  const included = await saveImage(page, '전체')
  const marked = await countMarkColors(page, included.content)
  expect(marked.orange).toBeGreaterThan(1000)
  expect(marked.blue).toBeGreaterThan(1000)

  await openExportMenu(page)
  await expect(getMarkChoice(page)).toBeChecked()
  await getMarkChoice(page).click()
  const plain = await download(page, () => page.getByRole('button', { name: '이미지 저장' }).click())
  expect(await countMarkColors(page, plain.content)).toEqual({ orange: 0, blue: 0 })

  // 한 번 고른 것은 도면을 보는 동안 남음
  await openExportMenu(page)
  await expect(getMarkChoice(page)).not.toBeChecked()
})

test('인쇄에도 마크업과 측정이 들어가고, 빼기로 고르면 빠진다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await drawMarks(page)
  const marked = await print(page)
  expect(marked.orange).toBeGreaterThan(1000)
  expect(marked.blue).toBeGreaterThan(1000)

  await openExportMenu(page)
  await getMarkChoice(page).click()
  await page.keyboard.press('Escape')
  expect(await print(page)).toEqual({ orange: 0, blue: 0 })
})

test('확대해 둔 채 전체를 저장해도 마크업이 화면에 맞춰 볼 때와 같은 굵기로 나온다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const at = await getSpot(page)
  await drawMarkup(page, '사각형', at(0.1, 0.1), at(0.3, 0.3))
  const fitted = await countMarkColors(page, (await saveImage(page, '전체')).content)

  await zoomIn(page)
  const zoomed = await countMarkColors(page, (await saveImage(page, '전체')).content)
  expect(zoomed.orange).toBeGreaterThan(fitted.orange * 0.8)
  expect(zoomed.orange).toBeLessThan(fitted.orange * 1.25)
})
