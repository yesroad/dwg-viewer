import { expect, test, type Page } from '@playwright/test'
import { chooseMarks, download, getMarkChoice, openExportMenu, saveImage, savePdf } from './export.ts'
import { countMarkColors, drawMarks, drawMarkup, getSpot, writeText } from './markup.ts'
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

// 그림에서 마크업의 주황이 닿은 가장 바깥 자리와 그림의 크기
function findMarkEdges(page: Page, png: Buffer) {
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    const edges = { left: image.width, top: image.height, right: -1, bottom: -1 }
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 200 && data[i + 1] > 80 && data[i + 1] < 160 && data[i + 2] < 80) {
        const x = (i / 4) % image.width
        const y = Math.floor(i / 4 / image.width)
        Object.assign(edges, {
          left: Math.min(edges.left, x),
          top: Math.min(edges.top, y),
          right: Math.max(edges.right, x),
          bottom: Math.max(edges.bottom, y),
        })
      }
    }
    return { ...edges, width: image.width, height: image.height }
  }, png.toString('base64'))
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

// 시험 도면은 화면보다 가로로 길어, 화면에 맞춰 보면 도면 아래에 빈 곳이 있음
test('도면 밖 빈 곳에 적은 마크업도 전체 범위와 인쇄에 들어가 잘리지 않고, 빼기로 고르면 도면 범위만 저장한다', async ({
  page,
}) => {
  await openFixture(page, 'texts.dxf')
  const at = await getSpot(page)
  await drawMarkup(page, '사각형', at(0.4, 1.05), at(0.6, 1.2))
  await writeText(page, at(0, 1.25), '도면 밖 메모')

  const marked = await findMarkEdges(page, (await saveImage(page, '전체')).content)
  expect(marked.right).toBeGreaterThan(marked.left)
  expect(marked.left).toBeGreaterThan(0)
  expect(marked.bottom).toBeLessThan(marked.height - 1)
  const markedPage = (await savePdf(page, '전체')).pageSizes[0]
  await print(page)
  const printed = await findMarkEdges(page, await readPrintImage(page))
  // 인쇄는 보이는 곳만이라, 화면 왼쪽 밖으로 나간 메모의 앞부분은 빠짐
  expect(printed.right).toBeGreaterThan(printed.left)
  expect(printed.bottom).toBeLessThan(printed.height - 1)

  await chooseMarks(page, false)
  const plain = await findMarkEdges(page, (await saveImage(page, '전체')).content)
  expect(plain.right).toBe(-1)
  expect(plain.width / plain.height).toBeGreaterThan((marked.width / marked.height) * 1.1)
  const plainPage = (await savePdf(page, '전체')).pageSizes[0]
  expect(plainPage[2] / plainPage[3]).toBeGreaterThan((markedPage[2] / markedPage[3]) * 1.1)
})
