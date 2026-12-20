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

export async function getBox(page: Page, selector: string) {
  const box = await page.locator(selector).locator('visible=true').first().boundingBox()
  if (!box) throw new Error(`화면에 없는 요소: ${selector}`)
  return { ...box, right: box.x + box.width, bottom: box.y + box.height }
}

// 시험 도면의 선은 빨간색, 문자는 노란색, 기본색 객체는 바탕에 따라 흰색이나 검은색, 그러데이션은 회색에서 흰색. 가장자리 처리로 색이 옅어져 값 대신 비율로 구분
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
      white: 0,
      black: 0,
      gradient: 0,
      left: image.width,
      top: image.height,
    }
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i]
      if (Math.min(red, data[i + 1], data[i + 2]) > 200) pixels.white += 1
      if (Math.max(red, data[i + 1], data[i + 2]) < 60) pixels.black += 1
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

// 바탕과 다른 점이 차지하는 범위. 도면 영역의 폭과 높이를 1로 본 값. covered는 서랍이나 버튼이 가려 빼고 볼 오른쪽과 아래쪽의 길이(px)
export async function readInkRange(page: Page, covered = { right: 0, bottom: 0 }) {
  const canvas = await getBox(page, 'canvas')
  const png = await page.screenshot({
    clip: { x: canvas.x, y: canvas.y, width: canvas.width - covered.right, height: canvas.height - covered.bottom },
  })
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    const range = { left: 1, top: 1, right: 0, bottom: 0 }
    for (let i = 0; i < data.length; i += 4) {
      if ([0, 1, 2].every((channel) => Math.abs(data[i + channel] - data[channel]) < 100)) continue
      const x = ((i / 4) % image.width) / image.width
      const y = Math.floor(i / 4 / image.width) / image.height
      range.left = Math.min(range.left, x)
      range.right = Math.max(range.right, x)
      range.top = Math.min(range.top, y)
      range.bottom = Math.max(range.bottom, y)
    }
    return range
  }, png.toString('base64'))
}
