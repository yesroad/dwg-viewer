import { expect, type Page } from '@playwright/test'
import { openFiles } from './library.ts'

type Frame = { left: number; top: number; right: number; bottom: number }

// 도면 위에 떠 있는 버튼과 측정값이 도면의 선과 섞여 읽히지 않게 찍는 동안만 숨기는 모양
const HIDE_FLOATING = 'button, output { opacity: 0 !important }'

export async function waitForDrawing(page: Page) {
  await expect(page.getByText('도면을 열었어요')).toBeVisible()
}

// 다른 도면을 보던 중이면 앞 도면의 알림이 잠깐 남아 있어 이름부터 확인
export async function waitForNextDrawing(page: Page, name: string) {
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await waitForDrawing(page)
}

export async function openFixture(page: Page, fileName: string) {
  await page.goto('/')
  await openFiles(page, fileName)
  await waitForDrawing(page)
}

// 도면의 왼쪽 위 쪽을 두 배 넘게 확대
export async function zoomIn(page: Page) {
  const { x, y, width, height } = await getBox(page, 'canvas')
  await page.mouse.move(x + width * 0.3, y + height * 0.3)
  await page.mouse.wheel(0, -600)
  await expect(page.getByText(/^[2-9]\d{2,}%$/)).toBeVisible()
}

export async function switchLayout(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByText('배치를 바꾸는 중이에요')).toHaveCount(0)
}

export const getBackground = (page: Page) => page.getByRole('combobox', { name: '배경' })

export async function selectBackground(page: Page, name: '검정' | '흰색' | '흑백') {
  await getBackground(page).selectOption(name)
  await expect(page.getByText('배경을 바꾸는 중이에요')).toHaveCount(0)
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

// 이미지의 크기와, 바탕과 다른 점이 차지하는 범위. 범위는 이미지의 폭과 높이를 1로 본 값
export async function readInk(page: Page, png: Buffer) {
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    const range = { width: image.width, height: image.height, left: 1, top: 1, right: 0, bottom: 0 }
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

// 도면 영역에서 바탕과 다른 점이 차지하는 범위. coveredRight는 서랍이 가려 빼고 볼 오른쪽의 길이(px)
export async function readInkRange(page: Page, coveredRight = 0) {
  const canvas = await getBox(page, 'canvas')
  const png = await page.screenshot({
    clip: { x: canvas.x, y: canvas.y, width: canvas.width - coveredRight, height: canvas.height },
    style: HIDE_FLOATING,
  })
  return readInk(page, png)
}

// 시험 도면의 테두리가 화면에서 차지하는 자리(px)
export async function readFrame(page: Page): Promise<Frame> {
  const { x, y, width, height } = await getBox(page, 'canvas')
  const { left, top, right, bottom } = await readInkRange(page)
  return { left: x + left * width, top: y + top * height, right: x + right * width, bottom: y + bottom * height }
}

export async function expectFrame(page: Page, expected: Frame) {
  const sides = ['left', 'top', 'right', 'bottom'] as const
  await expect
    .poll(async () => {
      const frame = await readFrame(page)
      return Math.max(...sides.map((side) => Math.abs(frame[side] - expected[side])))
    })
    .toBeLessThan(3)
}

// 창의 폭이나 높이 가운데 먼저 차는 쪽을 10%의 여백만 두고 채운 상태
export async function expectFitted(page: Page) {
  await expect
    .poll(async () => {
      const { left, top, right, bottom } = await readInkRange(page)
      return Math.max(right - left, bottom - top)
    })
    .toBeCloseTo(1 / 1.1, 1)
}

// 그 자리에 엔진이 그린 파란 측정선이 지나는지
export async function hasMeasureLine(page: Page, x: number, y: number) {
  const png = await page.screenshot({ clip: { x: x - 8, y: y - 8, width: 16, height: 16 }, style: HIDE_FLOATING })
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    return data.some((blue, i) => i % 4 === 2 && blue > 150 && blue > data[i - 2] * 1.5)
  }, png.toString('base64'))
}
