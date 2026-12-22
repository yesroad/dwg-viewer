import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { openFiles, OPENABLE_FORMATS_TEXT } from './library.ts'
import { openFixture, readPixels, readScreen, switchLayout, waitForDrawing } from './screen.ts'

test('DXF를 열면 선과 문자가 그려지고 바깥으로 나가는 요청이 없다', async ({ page, baseURL }) => {
  const externalRequests: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.startsWith('http') && new URL(url).origin !== baseURL) externalRequests.push(url)
  })

  await openFixture(page, 'basic.dxf')

  const pixels = await readScreen(page)
  expect(pixels.line).toBeGreaterThan(1000)
  expect(pixels.text).toBeGreaterThan(5000)
  expect(externalRequests).toEqual([])
})

test('배치로 시작하는 도면을 저장하면 뷰포트 속 선과 문자가 들어가고, 모형으로 바꾸면 바탕이 검정이 된다', async ({
  page,
}) => {
  await openFixture(page, 'paper.dxf')

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '내보내기' }).click()
  await page.getByRole('button', { name: '이미지 저장' }).click()
  const paper = await readPixels(page, await readFile(await (await download).path()))
  expect(paper.background).toBe('255,255,255')
  expect(paper.line).toBeGreaterThan(1000)
  expect(paper.text).toBeGreaterThan(5000)

  await switchLayout(page, '모형')
  const model = await readScreen(page)
  expect(model.background).toBe('0,0,0')
  expect(model.text).toBeGreaterThan(5000)
})

test('기본색 레이어를 따르는 그러데이션 해치가 한 가지 색으로 덮이지 않는다', async ({ page }) => {
  await openFixture(page, 'gradient.dxf')

  expect((await readScreen(page)).gradient).toBeGreaterThan(10_000)
})

// arrows.dxf의 화살촉은 새 버전의 캐드가 치수에 적는 것처럼 블록의 투명도를 따름. 선만 그리면 빨간 점이 2천 개를 넘지 않음
test('블록의 투명도를 따르는 화살촉도 화면에 칠한다', async ({ page }) => {
  await openFixture(page, 'arrows.dxf')

  expect((await readScreen(page)).line).toBeGreaterThan(5000)
})

test('브라우저가 그래픽 연결을 잃었다가 되찾으면 도면이 그대로 다시 나온다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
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
  await openFiles(page, { name: '평면도.hwp', content: '도면이 아닌 내용' })
  await expect(page.getByText(`${OPENABLE_FORMATS_TEXT} 파일만 열 수 있어요`)).toBeVisible()
  expect((await readScreen(page)).text).toBeGreaterThan(5000)
})

test.describe('도면 폰트', () => {
  // 서비스 워커가 대신 받은 요청은 늦추거나 막을 수 없기 때문
  test.use({ serviceWorkers: 'block' })

  // 엔진이 폰트를 기다리지 않는 조건. 한글 없이 숫자와 영문만 있고, 폰트 목록에 없는 romans.shx를 쓰는 도면
  test('늦게 도착해도 진행률을 보여 주며 기다렸다가 문자까지 그린다', async ({ page }) => {
    await page.route('**/noto-sans-kr.woff', async (route) => {
      await page.waitForTimeout(2000)
      await route.continue()
    })
    await page.goto('/')
    await openFiles(page, 'numbers.dxf')
    await expect(page.getByRole('progressbar', { name: '도면 읽기' })).toBeVisible()
    await waitForDrawing(page)

    expect((await readScreen(page)).text).toBeGreaterThan(10_000)
  })

  test('받지 못하면 연결을 확인하라고 알리고, 다시 열면 문자까지 그린다', async ({ page }) => {
    await page.route('**/noto-sans-kr.woff', (route) => route.abort())
    await page.goto('/')
    await openFiles(page, 'basic.dxf')
    await expect(page.getByRole('alert')).toContainText('인터넷 연결을 확인하고 다시 열어 주세요.')
    // 파일 탓이 아니므로 목록에 열지 못한 도면으로 남지 않아야 함
    await expect(page.getByRole('link', { name: /basic\.dxf/ })).toBeVisible()

    await page.unroute('**/noto-sans-kr.woff')
    await page.getByRole('button', { name: '다시 열기' }).click()
    await waitForDrawing(page)
    expect((await readScreen(page)).text).toBeGreaterThan(5000)
  })
})
