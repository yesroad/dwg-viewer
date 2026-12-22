import { test as base, expect, type Page } from '@playwright/test'
import { openFiles } from './library.ts'
import { countMarkColors } from './markup.ts'

// 바깥으로 나가는 요청이 하나라도 있으면 실패하는 시험
export const test = base.extend<{ outsideGuard: void }>({
  outsideGuard: [
    async ({ page, baseURL }, use) => {
      const externalRequests: string[] = []
      page.on('request', (request) => {
        const url = request.url()
        if (url.startsWith('http') && new URL(url).origin !== baseURL) externalRequests.push(url)
      })
      await use()
      expect(externalRequests).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export const getPasswordDialog = (page: Page) => page.getByRole('dialog', { name: '비밀번호 입력' })

export async function waitForPage(page: Page) {
  await expect(page.getByText('PDF를 열었어요')).toBeAttached()
  await expect(page.getByText('쪽을 그리는 중이에요')).toHaveCount(0)
}

export async function openPdf(page: Page, name: string, content: Buffer) {
  await page.goto('/')
  await openFiles(page, { name, content })
}

export async function expectPage(page: Page, number: number, count: number) {
  await expect(page.getByText(`${number} / ${count}쪽`).locator('visible=true')).toBeVisible()
  await waitForPage(page)
}

// 쪽이 놓인 자리와, 쪽을 보여 주는 칸의 자리(px). 돌려 보는 중에도 화면에 보이는 그대로
export function readPlace(page: Page) {
  return page
    .locator('canvas')
    .first()
    .evaluate((canvas) => {
      const sheet = canvas.getBoundingClientRect()
      const stage = canvas.parentElement!.getBoundingClientRect()
      return {
        ratio: sheet.width / sheet.height,
        // 1이면 폭이나 높이 가운데 먼저 차는 쪽을 꽉 채운 상태
        filled: Math.max(sheet.width / stage.width, sheet.height / stage.height),
        left: sheet.left,
        top: sheet.top,
        width: sheet.width,
        middle: { x: (stage.left + stage.right) / 2, y: (stage.top + stage.bottom) / 2 },
      }
    })
}

export async function expectFittedPage(page: Page, ratio: number) {
  const place = await readPlace(page)
  expect(place.filled).toBeCloseTo(1, 2)
  expect(place.ratio).toBeCloseTo(ratio, 1)
}

// 화면 한가운데에 찾은 글자를 두른 파란 테두리가 있는지
export async function hasMarkInMiddle(page: Page) {
  const { middle } = await readPlace(page)
  const clip = { x: middle.x - 150, y: middle.y - 40, width: 300, height: 80 }
  return (await countMarkColors(page, await page.screenshot({ clip }))).blue > 50
}

// 빨간 세로선 가운데 제 색을 다 낸 점의 비율. 그림을 늘려서만 보여 주면 가장자리가 번져 낮아짐
export async function readSharpness(page: Page, x: number, y: number) {
  const png = await page.screenshot({ clip: { x: x - 20, y, width: 40, height: 4 } })
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    const greens = Array.from({ length: data.length / 4 }, (_, index) => data[index * 4 + 1]).filter(
      (green) => green < 250,
    )
    return greens.filter((green) => green < 20).length / greens.length
  }, png.toString('base64'))
}
