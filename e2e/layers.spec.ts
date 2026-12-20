import { expect, test, type Page } from '@playwright/test'
import { saveImage } from './export.ts'
import { openFixture, readScreen, switchLayout } from './screen.ts'

const FROZEN_LAYER = 'M-설비_급수배관_지하1층_기계실_연결부'

const getCheckbox = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true })

const readLines = async (page: Page) => (await readScreen(page)).line
const readYellow = async (page: Page) => (await readScreen(page)).text

// 바탕과 다른 점이 가장 많은 가로줄에서 끊긴 토막의 수. 실선이면 하나
async function countDashesIn(page: Page, png: Buffer) {
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const [background] = context.getImageData(0, 0, 1, 1).data
    let fullest: boolean[] = []
    for (let y = 0; y < image.height; y += 1) {
      const { data } = context.getImageData(0, y, image.width, 1)
      const row = Array.from({ length: image.width }, (_, x) => Math.abs(data[x * 4] - background) > 100)
      if (row.filter(Boolean).length > fullest.filter(Boolean).length) fullest = row
    }
    return fullest.filter((isDrawn, x) => isDrawn && !fullest[x - 1]).length
  }, png.toString('base64'))
}

const countDashes = async (page: Page) => countDashesIn(page, await page.locator('canvas').first().screenshot())

// 이 도면의 점선은 전체 보기에서 간격이 너무 좁아 실선으로 보임
async function showDashedLayerOnly(page: Page, name: string) {
  await page.getByRole('button', { name: '전체 끄기' }).click()
  await getCheckbox(page, name).check()
  await expect.poll(() => countDashes(page)).toBe(1)
}

test('레이어 100개 도면에서 L을 누르고 이름으로 찾아 끄면 그 레이어만 사라진다', async ({ page }) => {
  await openFixture(page, 'layers.dxf')
  await expect(page.getByText('100개 중 98개 켜짐')).toBeVisible()
  const before = await readLines(page)

  await page.keyboard.press('l')
  await page.keyboard.type('기둥')
  await expect(page.getByText('검색 결과 1개')).toBeVisible()
  await getCheckbox(page, 'S-기둥').uncheck()

  await expect.poll(() => readLines(page)).toBeLessThan(before)
  expect(await readLines(page)).toBeGreaterThan(100)

  await getCheckbox(page, 'S-기둥').check()
  await expect.poll(() => readLines(page)).toBe(before)
})

test('꺼진 채 열린 레이어와 동결된 레이어도 켜면 보인다', async ({ page }) => {
  await openFixture(page, 'layers.dxf')
  expect(await readYellow(page)).toBe(0)

  await getCheckbox(page, FROZEN_LAYER).check()
  await expect.poll(() => readYellow(page)).toBeGreaterThan(100)
  const frozenOnly = await readYellow(page)

  await getCheckbox(page, 'E-전등').check()
  await expect.poll(() => readYellow(page)).toBeGreaterThan(frozenOnly + 100)
})

test('검색하는 중에는 찾은 레이어만 한꺼번에 켜고 끈다', async ({ page }) => {
  await openFixture(page, 'layers.dxf')
  const searchField = page.getByRole('searchbox', { name: '레이어 이름 검색' })

  await searchField.fill('a-')
  await page.getByRole('button', { name: '결과 끄기' }).click()
  await searchField.fill('')
  await expect(page.getByText('100개 중 96개 켜짐')).toBeVisible()
  await expect(getCheckbox(page, 'A-가구')).not.toBeChecked()
  await expect(getCheckbox(page, 'S-기둥')).toBeChecked()

  await page.getByRole('button', { name: '전체 끄기' }).click()
  await expect(page.getByText('100개 중 0개 켜짐')).toBeVisible()
  await expect.poll(() => readLines(page)).toBe(0)

  await page.getByRole('button', { name: '전체 켜기' }).click()
  await expect(page.getByText('100개 중 100개 켜짐')).toBeVisible()
  await expect.poll(() => readYellow(page)).toBeGreaterThan(100)
})

test('현재 레이어까지 모두 끌 수 있다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await page.getByRole('button', { name: '전체 끄기' }).click()
  await expect(page.getByText('3개 중 0개 켜짐')).toBeVisible()
  await expect.poll(async () => (await readScreen(page)).line).toBe(0)
})

test('찾는 레이어가 없으면 알린다', async ({ page }) => {
  await openFixture(page, 'layers.dxf')
  await page.getByRole('searchbox', { name: '레이어 이름 검색' }).fill('없는 레이어')
  await expect(page.getByText('검색 결과가 없어요')).toBeVisible()
})

test('흑백에서 켠 레이어도 흑백으로 보인다', async ({ page }) => {
  await openFixture(page, 'layers.dxf')
  await page.getByRole('combobox', { name: '배경' }).selectOption('흑백')
  await expect.poll(() => readLines(page)).toBe(0)
  const before = await readScreen(page)

  await getCheckbox(page, FROZEN_LAYER).check()
  await expect.poll(async () => (await readScreen(page)).gradient).toBeGreaterThan(before.gradient + 100)
  expect(await readYellow(page)).toBe(0)
})

test('점선 레이어를 켠 뒤 확대하면 점선으로 보인다', async ({ page }) => {
  await openFixture(page, 'layers.dxf')
  await showDashedLayerOnly(page, 'E-전등')
  await page.getByRole('button', { name: '전체 보기' }).click()
  await expect.poll(() => countDashes(page)).toBeGreaterThan(10)
})

test('화면에서 실선으로 뭉친 점선이 저장한 이미지에서는 점선으로 나온다', async ({ page }) => {
  await openFixture(page, 'layers.dxf')
  await showDashedLayerOnly(page, 'E-전등')
  const { content } = await saveImage(page, '현재 화면')
  expect(await countDashesIn(page, content)).toBeGreaterThan(10)
})

test('흑백인 채로 배치를 오간 뒤에도 블록 안의 점선이 확대하면 점선으로 보인다', async ({ page }) => {
  await openFixture(page, 'layers.dxf')
  await showDashedLayerOnly(page, 'A-가구')
  await page.getByRole('combobox', { name: '배경' }).selectOption('흑백')
  await switchLayout(page, 'Layout1')
  await switchLayout(page, '모형')
  await expect.poll(() => countDashes(page)).toBeGreaterThan(10)
})

test.describe('패널을 늘 보일 자리가 없는 PC', () => {
  test.use({ viewport: { width: 1100, height: 800 } })

  test('L을 누르면 서랍이 열리고 바로 검색할 수 있다', async ({ page }) => {
    await openFixture(page, 'layers.dxf')
    await page.keyboard.press('l')
    const drawer = page.getByRole('dialog', { name: '레이어' })
    await expect(drawer.getByRole('searchbox', { name: '레이어 이름 검색' })).toBeFocused()
    await page.keyboard.type('기둥')
    await expect(drawer.getByRole('checkbox')).toHaveCount(1)
  })
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('시트에서 검색해도 시트의 높이가 그대로고, 끈 레이어는 도면에서 사라진다', async ({ page }) => {
    await openFixture(page, 'layers.dxf')
    const before = await readLines(page)

    await page.getByRole('button', { name: '레이어' }).tap()
    const sheet = page.getByRole('dialog', { name: '레이어' })
    await expect(sheet).not.toHaveAttribute('data-starting-style')
    const height = (await sheet.boundingBox())?.height
    await sheet.getByRole('searchbox', { name: '레이어 이름 검색' }).fill('기둥')
    await expect(sheet.getByRole('checkbox')).toHaveCount(1)
    expect((await sheet.boundingBox())?.height).toBe(height)

    await getCheckbox(page, 'S-기둥').uncheck()
    await sheet.getByRole('button', { name: '닫기' }).tap()
    await expect(sheet).toHaveCount(0)
    expect(await readLines(page)).toBeLessThan(before)
  })
})
