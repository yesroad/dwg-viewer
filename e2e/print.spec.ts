import { expect, test, type Page } from '@playwright/test'
import { countDashes, countDashesIn, showDashedLayerOnly } from './dashes.ts'
import { openExportMenu } from './export.ts'
import { openFullView } from './fullView.ts'
import { getBox, openFixture, readInk, readInkRange, readPixels, readScreen } from './screen.ts'

declare global {
  interface Window {
    printCount: number
  }
}

// 인쇄 창이 실제로 뜨면 테스트가 멈추므로 부른 횟수만 세고, 창을 닫았을 때의 알림을 흉내 냄
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.printCount = 0
    window.print = () => {
      window.printCount += 1
      window.dispatchEvent(new Event('afterprint'))
    }
  })
})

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

async function countPaper(page: Page, isLandscape: boolean) {
  const pdf = await page.pdf({ format: 'A4', landscape: isLandscape })
  return pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length
}

async function expectOnePaper(page: Page) {
  expect(await countPaper(page, false)).toBe(1)
  expect(await countPaper(page, true)).toBe(1)
}

test('둘레의 여백 없이 도면만 흰 바탕에 검정 선으로 종이 한 장에 나오고, 보던 배경은 그대로다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  const screen = await readScreen(page)
  await page.getByRole('button', { name: '인쇄' }).click()
  await expect.poll(() => page.evaluate(() => window.printCount)).toBe(1)

  const image = await readPrintImage(page)
  expect(await readPixels(page, image)).toMatchObject({ background: '255,255,255', line: 0, text: 0 })
  const { left, top, right, bottom } = await readInk(page, image)
  expect(right - left).toBeGreaterThan(0.95)
  expect(bottom - top).toBeGreaterThan(0.9)
  await expectOnePaper(page)
  expect(await readScreen(page)).toEqual(screen)
})

test('도면의 일부만 보이는 상태에서 Ctrl+P를 누르면 보이는 부분만 나온다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  const { x, y, width, height } = await getBox(page, 'canvas')
  await page.mouse.move(x + width * 0.6, y + height * 0.5)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.2, y + height * 0.5, { steps: 5 })
  await page.mouse.up()
  const seen = await readInkRange(page)
  expect(seen.left).toBeCloseTo(0, 2)

  await page.keyboard.press('Control+p')
  await expect.poll(() => page.evaluate(() => window.printCount)).toBe(1)
  const image = await readInk(page, await readPrintImage(page))
  expect(image.left).toBeCloseTo(0, 2)
  expect(image.right).toBeGreaterThan(0.9)
  const seenRatio = ((seen.right - seen.left) * width) / ((seen.bottom - seen.top) * height)
  expect(image.width / image.height / seenRatio).toBeCloseTo(1, 1)
})

test('도면만 보는 중에도 Ctrl+P로 인쇄한다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await openFullView(page)
  await page.keyboard.press('Control+p')
  await expect.poll(() => page.evaluate(() => window.printCount)).toBe(1)
  expect((await readInk(page, await readPrintImage(page))).right).toBeGreaterThan(0.95)
})

test('화면에서 실선으로 뭉친 블록 안의 점선이 종이에는 점선으로 나오고, 인쇄한 뒤에 확대한 화면에서도 점선이다', async ({
  page,
}) => {
  await openFixture(page, 'layers.dxf')
  await showDashedLayerOnly(page, 'A-가구')
  await page.keyboard.press('Control+p')
  await expect.poll(() => page.evaluate(() => window.printCount)).toBe(1)
  expect(await countDashesIn(page, await readPrintImage(page))).toBeGreaterThan(10)

  await page.getByRole('button', { name: '전체 보기' }).click()
  await expect.poll(() => countDashes(page)).toBeGreaterThan(10)
})

test('인쇄한 이미지는 화면을 다시 누를 때까지만 남아, 나중에 브라우저로 인쇄해도 앞의 도면이 나오지 않는다', async ({
  page,
}) => {
  await openFixture(page, 'basic.dxf')
  await page.getByRole('button', { name: '인쇄' }).click()
  await expect(page.locator('.print-area')).toBeAttached()
  await page.getByRole('button', { name: '전체 보기' }).first().click()
  await expect(page.locator('.print-area')).not.toBeAttached()
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('세로로 긴 화면에서도 가로로 긴 도면이 종이 폭을 채운다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await openExportMenu(page)
    await page.getByRole('button', { name: '인쇄' }).click()
    await expect.poll(() => page.evaluate(() => window.printCount)).toBe(1)

    const { width, height, left, right } = await readInk(page, await readPrintImage(page))
    expect(width).toBeGreaterThan(height)
    expect(right - left).toBeGreaterThan(0.95)
    await expectOnePaper(page)
  })
})
