import { expect, type Page } from '@playwright/test'

// 바탕과 다른 점이 가장 많은 가로줄에서 끊긴 토막의 수. 실선이면 하나
export async function countDashesIn(page: Page, png: Buffer) {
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

export const countDashes = async (page: Page) => countDashesIn(page, await page.locator('canvas').first().screenshot())

// 이 도면의 점선은 전체 보기에서 간격이 너무 좁아 실선으로 보임
export async function showDashedLayerOnly(page: Page, name: string) {
  await page.getByRole('button', { name: '전체 끄기' }).click()
  await page.getByRole('checkbox', { name, exact: true }).check()
  await expect.poll(() => countDashes(page)).toBe(1)
}
