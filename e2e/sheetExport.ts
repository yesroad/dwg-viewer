import { expect, type Page } from '@playwright/test'
import { openExportMenu } from './export.ts'

export const getSheetChoice = (page: Page, number: number) =>
  page.getByRole('button', { name: `${number}번째 장`, exact: true })

export async function openSheets(page: Page) {
  await openExportMenu(page)
  await page.getByRole('button', { name: '도곽별', exact: true }).click()
}

// 그림의 네 변에 빨간 도곽선이 몇 점씩 닿았는지. 시험 도면의 도곽은 빨간 레이어
export function countEdgeRed(page: Page, png: Buffer) {
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const isRed = (x: number, y: number) => {
      const [red, green, blue] = context.getImageData(x, y, 1, 1).data
      return red > 50 && green < red / 3 && blue < red / 3
    }
    // 선의 굵기만큼 안쪽까지 봄
    const countLine = (at: (step: number, depth: number) => [number, number], length: number) => {
      let count = 0
      for (let step = 0; step < length; step += 10) {
        if ([0, 1, 2, 3].some((depth) => isRed(...at(step, depth)))) count += 1
      }
      return count / Math.ceil(length / 10)
    }
    const { width, height } = image
    return {
      width,
      height,
      left: countLine((step, depth) => [depth, step], height),
      right: countLine((step, depth) => [width - 1 - depth, step], height),
      top: countLine((step, depth) => [step, depth], width),
      bottom: countLine((step, depth) => [step, height - 1 - depth], width),
    }
  }, png.toString('base64'))
}

export async function expectSheetCount(page: Page, total: number, chosen: number) {
  await expect(page.getByText(`${total}장 중 ${chosen}장`)).toBeVisible()
}
