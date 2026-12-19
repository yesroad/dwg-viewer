import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

// 시험 도면의 선은 빨간색, 문자는 노란색 레이어. 가장자리 처리로 색이 옅어져 값 대신 비율로 구분
async function readPixels(page: Page, png: Buffer): Promise<{ background: string; line: number; text: number }> {
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    const pixels = { background: data.slice(0, 3).join(), line: 0, text: 0 }
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i]
      if (red < 60 || data[i + 2] > red / 2) continue
      if (data[i + 1] > red / 2) pixels.text += 1
      else pixels.line += 1
    }
    return pixels
  }, png.toString('base64'))
}

test('DXF를 열면 선과 문자가 그려지고 바깥으로 나가는 요청이 없다', async ({ page, baseURL }) => {
  const externalRequests: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.startsWith('http') && new URL(url).origin !== baseURL) externalRequests.push(url)
  })

  await page.goto('/spike')
  await page.getByLabel('파일 열기').setInputFiles('src/test/fixtures/basic.dxf')
  await expect(page.getByText('다 그림')).toBeVisible()

  const pixels = await readPixels(page, await page.locator('canvas').first().screenshot())
  expect(pixels.line).toBeGreaterThan(1000)
  expect(pixels.text).toBeGreaterThan(5000)
  expect(externalRequests).toEqual([])
})

test('배치로 시작하는 도면을 저장하면 뷰포트 속 선과 문자가 들어가고, 모형으로 바꾸면 바탕이 검정이 된다', async ({
  page,
}) => {
  await page.goto('/spike')
  await page.getByLabel('파일 열기').setInputFiles('src/test/fixtures/paper.dxf')
  await expect(page.getByText('다 그림')).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'PNG 저장' }).click()
  await page.getByRole('button', { name: '긴 변 4,000 px' }).click()
  const paper = await readPixels(page, await readFile(await (await download).path()))
  expect(paper.background).toBe('255,255,255')
  expect(paper.line).toBeGreaterThan(1000)
  expect(paper.text).toBeGreaterThan(5000)

  await page.getByRole('button', { name: '배치 전환' }).click()
  await page.getByRole('button', { name: '모형' }).click()
  await expect(page.getByText(/배치 \d/)).toBeVisible()
  const model = await readPixels(page, await page.locator('canvas').first().screenshot())
  expect(model.background).toBe('0,0,0')
  expect(model.text).toBeGreaterThan(5000)
})

test('깨진 DWG를 열면 DWG 읽기 워커가 답하고 실패로 표시된다', async ({ page }) => {
  const wasm = page.waitForResponse('**/workers/libredwg-web.wasm')

  await page.goto('/spike')
  await page.getByLabel('파일 열기').setInputFiles({
    name: 'broken.dwg',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('도면이 아닌 내용'),
  })

  expect((await wasm).ok()).toBe(true)
  await expect(page.getByText('도면을 열지 못함')).toBeVisible()
})
