import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { addFolder, enterFolder, openFiles } from './library.ts'
import { expectFitted, getBox, openFixture, readPixels, readScreen, switchLayout, waitForDrawing } from './screen.ts'

const LARGE_BYTES = 8 * 1024 * 1024

async function readDarkest(page: Page, png: Buffer) {
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    return Math.min(...context.getImageData(0, 0, image.width, image.height).data)
  }, png.toString('base64'))
}

test('F를 누르면 전체 보기로 돌아온다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await expect(page.getByText('100%')).toBeVisible()
  const fitted = await readScreen(page)

  await page.mouse.move(500, 300)
  await page.mouse.wheel(0, -300)
  await expect(page.getByText('100%')).toHaveCount(0)
  await page.mouse.click(500, 300)
  await page.keyboard.press('f')

  await expect(page.getByText('100%')).toBeVisible()
  await expect.poll(() => readScreen(page)).toEqual(fitted)
})

test('전체 보기였으면 창 크기를 바꿔도 도면 전체가 꽉 차게 보인다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await expectFitted(page)
  await page.setViewportSize({ width: 1280, height: 420 })
  await expectFitted(page)
  await page.setViewportSize({ width: 1280, height: 1000 })
  await expectFitted(page)
  await expect(page.getByText('100%')).toBeVisible()
})

test('도면을 누른 뒤에도 엔진의 명령줄이 뜨지 않는다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await page.mouse.click(500, 300)
  await page.keyboard.press('Control+9')
  // 명령줄이 뜬다면 떴을 만큼의 시간
  await page.waitForTimeout(500)
  await expect(page.getByPlaceholder('명령 입력')).toBeHidden()
})

test('흑백인 채로 배치를 바꿔도 선에 색이 남지 않는다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  expect((await readScreen(page)).line).toBeGreaterThan(100)
  await page.getByRole('combobox', { name: '배경' }).selectOption('흑백')
  await switchLayout(page, '모형')
  expect((await readScreen(page)).line).toBe(0)
})

test.describe('고해상도 휴대폰의 첫 도면', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true })

  test('처음 그린 도면이 화면과 240px 썸네일에 모두 보인다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await expect.poll(async () => (await readScreen(page)).line).toBeGreaterThan(0)
    await page.getByRole('button', { name: '도면 목록' }).click()
    const thumbnail = page.getByRole('link', { name: /basic\.dxf/ }).locator('img')
    await expect.poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(240)
    expect((await readPixels(page, await thumbnail.screenshot())).line).toBeGreaterThan(0)
  })
})

test('깨진 도면이면 이유와 해결 방법을 알리고 목록의 행에 표시한다', async ({ page }) => {
  await page.goto('/')
  await openFiles(page, { name: '받다가 끊긴 도면.dwg', content: 'AC1032 도면이 아닌 내용' })

  await expect(page.getByRole('alert')).toContainText('파일을 열 수 없어요')
  await expect(page.getByRole('alert')).toContainText('원본을 다시 받아서 추가해 주세요.')
  await expect(page.getByRole('button', { name: /받다가 끊긴 도면\.dwg 손상된 파일이에요/ })).toBeVisible()
})

test('목록에 없는 도면의 주소로 들어오면 알린다', async ({ page }) => {
  await page.goto('/viewer/없는-도면')
  await expect(page.getByText('도면을 찾을 수 없어요')).toBeVisible()
})

test('기준 크기를 넘는 도면은 열기 전에 알리고, 한 번 연 뒤에는 바로 연다', async ({ page }) => {
  const basic = await readFile('src/test/fixtures/basic.dxf', 'utf8')
  const comment = `999\n${'주석'.repeat(40)}\n`
  const comments = comment.repeat(Math.ceil(LARGE_BYTES / Buffer.byteLength(comment)))
  await page.goto('/')
  await openFiles(page, { name: '큰 도면.dxf', content: basic.replace(/ *0\r?\nEOF/, `${comments}$&`) })
  await expect(page.getByText('큰 도면이에요')).toBeVisible()
  await expect(page.getByText('약 10~30초')).toBeVisible()
  await expect(page.getByText('도면을 열었어요')).toHaveCount(0)

  await page.getByRole('button', { name: '도면 열기' }).click()
  await waitForDrawing(page)
  await expect(page.getByRole('link', { name: /큰 도면\.dxf/ }).locator('img')).toBeVisible()
  await page.reload()
  await waitForDrawing(page)
})

test.describe('엔진 묶음을 받지 못한 화면', () => {
  test.use({ serviceWorkers: 'block' })

  test('연결을 확인하라고 알리고, 다시 열면 도면이 나온다', async ({ page }) => {
    await page.route('**/assets/DrawingViewer-*.js', (route) => route.abort())
    await page.goto('/')
    await openFiles(page, 'basic.dxf')
    await expect(page.getByRole('alert')).toContainText('인터넷 연결을 확인하고 다시 열어 주세요.')

    await page.unroute('**/assets/DrawingViewer-*.js')
    await page.getByRole('button', { name: '다시 열기' }).click()
    await waitForDrawing(page)
  })
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('막대가 도면을 덮지 않고, 전체 보기에서 도면이 도면 영역 안에 들어온다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    const header = await getBox(page, 'header')
    const canvas = await getBox(page, 'canvas')
    const tools = await getBox(page, '[role="toolbar"]')
    expect(canvas.y).toBeGreaterThanOrEqual(header.bottom)
    expect(canvas.bottom).toBeLessThanOrEqual(tools.y)

    await page.getByRole('button', { name: '전체 보기' }).click()
    const { left, top } = await readScreen(page)
    expect(left).toBeGreaterThan(0)
    expect(top).toBeGreaterThan(0)
  })

  test('뒤로 버튼은 보던 폴더의 목록으로 돌아가고 방문 기록을 더 쌓지 않는다', async ({ page }) => {
    await page.goto('/')
    await addFolder(page, '마산')
    await enterFolder(page, '마산')
    await openFiles(page, 'basic.dxf')
    await waitForDrawing(page)

    await page.getByRole('button', { name: '도면 목록' }).click()
    await expect(page.getByRole('link', { name: /basic\.dxf/ })).toBeVisible()
    await expect(page.getByRole('button', { name: '상위 폴더' })).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL('/')
  })

  test('주소로 바로 들어온 뷰어의 뒤로 버튼도 목록으로 간다', async ({ page, context }) => {
    await openFixture(page, 'basic.dxf')
    const opened = await context.newPage()
    await opened.goto(page.url())
    await opened.getByRole('button', { name: '도면 목록' }).click()
    await expect(opened).toHaveURL('/')
  })
})

test.describe('도면을 여는 휴대폰', () => {
  // 서비스 워커가 대신 받은 요청은 늦출 수 없기 때문
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' })

  test('다 연 뒤에도 도면 영역의 크기가 그대로라 도면을 두 번 그리지 않는다', async ({ page }) => {
    await page.route('**/noto-sans-kr.woff', async (route) => {
      await page.waitForTimeout(1000)
      await route.continue()
    })
    await page.goto('/')
    await openFiles(page, 'basic.dxf')
    await expect(page.getByRole('progressbar', { name: '도면 읽기' })).toBeVisible()
    const opening = await getBox(page, '[role="toolbar"]')
    await waitForDrawing(page)
    expect(await getBox(page, '[role="toolbar"]')).toEqual(opening)
  })
})

test.describe('화면 배율이 정수가 아닌 휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true })

  test('도면 영역의 높이가 소수여도 흰 도면 아래에 어두운 줄이 없다', async ({ page }) => {
    await openFixture(page, 'paper.dxf')
    await page.addStyleTag({ content: '#root > div { height: 640.8px !important }' })
    const tools = await getBox(page, '[role="toolbar"]')
    const image = await page.screenshot({ clip: { x: 10, y: tools.y - 4, width: 4, height: 8 } })
    expect(await readDarkest(page, image)).toBeGreaterThan(220)
  })
})

test.describe('가로로 든 휴대폰', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })

  test('도구 막대가 오른쪽에 세로로 서고 모형/배치 줄은 위 막대 안에 있다', async ({ page }) => {
    await openFixture(page, 'paper.dxf')
    const header = await getBox(page, 'header')
    const layouts = await getBox(page, '[aria-label="모형/배치"]')
    const canvas = await getBox(page, 'canvas')
    const tools = await getBox(page, '[role="toolbar"]')
    expect(layouts.bottom).toBeLessThanOrEqual(header.bottom)
    expect(canvas.right).toBeLessThanOrEqual(tools.x)
    expect(tools.right).toBe(844)
    expect(tools.height).toBeGreaterThan(tools.width)

    const measure = await page.getByRole('button', { name: '측정' }).boundingBox()
    const exportButton = await page.getByRole('button', { name: '내보내기' }).boundingBox()
    expect(measure?.x).toBe(exportButton?.x)
  })
})
