import { expect, type Page } from '@playwright/test'
import { openFiles } from './library.ts'

export async function waitForDrawing(page: Page) {
  await expect(page.getByText('도면을 열었어요')).toBeVisible()
}

export async function openFixture(page: Page, fileName: string) {
  await page.goto('/')
  await openFiles(page, fileName)
  await waitForDrawing(page)
}

export async function switchLayout(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByText('배치를 바꾸는 중이에요')).toHaveCount(0)
}

// 시험 도면의 선은 빨간색, 문자는 노란색, 그러데이션은 회색에서 흰색. 가장자리 처리로 색이 옅어져 값 대신 비율로 구분
export async function readPixels(page: Page, png: Buffer) {
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    const pixels = {
      background: data.slice(0, 3).join(),
      line: 0,
      text: 0,
      gradient: 0,
      left: image.width,
      top: image.height,
    }
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i]
      if (red > 100 && red < 240 && data[i + 2] >= red) pixels.gradient += 1
      if (red < 60 || data[i + 2] > red / 2) continue
      if (data[i + 1] > red / 2) {
        pixels.text += 1
        continue
      }
      pixels.line += 1
      pixels.left = Math.min(pixels.left, (i / 4) % image.width)
      pixels.top = Math.min(pixels.top, Math.floor(i / 4 / image.width))
    }
    return pixels
  }, png.toString('base64'))
}

export async function readScreen(page: Page) {
  return readPixels(page, await page.locator('canvas').first().screenshot())
}
