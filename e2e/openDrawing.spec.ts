import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { openFixture, readPixels, readScreen } from './screen.ts'

test('DXF를 열면 선과 문자가 그려지고 바깥으로 나가는 요청이 없다', async ({ page, baseURL }) => {
  const externalRequests: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.startsWith('http') && new URL(url).origin !== baseURL) externalRequests.push(url)
  })

  await openFixture(page, 'basic.dxf')
  await expect(page.getByText('도면을 열었어요')).toBeVisible()

  const pixels = await readScreen(page)
  expect(pixels.line).toBeGreaterThan(1000)
  expect(pixels.text).toBeGreaterThan(5000)
  expect(externalRequests).toEqual([])
})

test('배치로 시작하는 도면을 저장하면 뷰포트 속 선과 문자가 들어가고, 모형으로 바꾸면 바탕이 검정이 된다', async ({
  page,
}) => {
  await openFixture(page, 'paper.dxf')
  await expect(page.getByText('도면을 열었어요')).toBeVisible()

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
  const model = await readScreen(page)
  expect(model.background).toBe('0,0,0')
  expect(model.text).toBeGreaterThan(5000)
})

test('기본색 레이어를 따르는 그러데이션 해치가 한 가지 색으로 덮이지 않는다', async ({ page }) => {
  await openFixture(page, 'gradient.dxf')
  await expect(page.getByText('도면을 열었어요')).toBeVisible()

  expect((await readScreen(page)).gradient).toBeGreaterThan(10_000)
})

test('브라우저가 그래픽 연결을 잃었다가 되찾으면 도면이 그대로 다시 나온다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  await expect(page.getByText('도면을 열었어요')).toBeVisible()
  const before = await readScreen(page)

  await page
    .locator('canvas')
    .first()
    .evaluate(async (canvas: HTMLCanvasElement) => {
      const connection = canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!
      const waitFor = (type: string) =>
        new Promise((resolve) => canvas.addEventListener(type, () => setTimeout(resolve), { once: true }))
      const lost = waitFor('webglcontextlost')
      connection.loseContext()
      await lost
      const restored = waitFor('webglcontextrestored')
      connection.restoreContext()
      await restored
    })
  await expect.poll(() => readScreen(page)).toEqual(before)
})

test('도면이 아닌 파일을 고르면 알림만 뜨고 보던 도면은 그대로다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await expect(page.getByText('도면을 열었어요')).toBeVisible()
  await expect(page.getByLabel('파일 열기')).toHaveAttribute('accept', '.dwg,.dxf')

  await page.getByLabel('파일 열기').setInputFiles({
    name: '평면도.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('도면이 아닌 내용'),
  })
  await expect(page.getByText('DWG, DXF 파일만 열 수 있어요')).toBeVisible()
  await expect(page.getByText('도면을 열었어요')).toBeVisible()
  expect((await readScreen(page)).text).toBeGreaterThan(5000)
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
  await expect(page.getByText('도면을 열지 못했어요')).toBeVisible()
})

test.describe('도면 폰트', () => {
  // 서비스 워커가 대신 받은 요청은 늦추거나 막을 수 없기 때문
  test.use({ serviceWorkers: 'block' })

  // 엔진이 폰트를 기다리지 않는 조건. 한글 없이 숫자와 영문만 있고, 폰트 목록에 없는 romans.shx를 쓰는 도면
  test('늦게 도착해도 기다렸다가 문자까지 그린다', async ({ page }) => {
    await page.route('**/noto-sans-kr.woff', async (route) => {
      await page.waitForTimeout(2000)
      await route.continue()
    })
    await openFixture(page, 'numbers.dxf')
    await expect(page.getByText('도면을 열었어요')).toBeVisible()

    expect((await readScreen(page)).text).toBeGreaterThan(10_000)
  })

  test('받지 못하면 실패로 알리고, 다시 열면 문자까지 그린다', async ({ page }) => {
    await page.route('**/noto-sans-kr.woff', (route) => route.abort())
    await openFixture(page, 'basic.dxf')
    await expect(page.getByText('도면을 열지 못했어요')).toBeVisible()

    await page.unroute('**/noto-sans-kr.woff')
    await page.getByLabel('파일 열기').setInputFiles('src/test/fixtures/basic.dxf')
    await expect(page.getByText('도면을 열었어요')).toBeVisible()
    expect((await readScreen(page)).text).toBeGreaterThan(5000)
  })
})
