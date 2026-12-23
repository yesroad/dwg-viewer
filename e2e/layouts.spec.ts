import { expect, test, type Page } from '@playwright/test'
import {
  getBackground,
  getBox,
  openFixture,
  readInkRange,
  readScreen,
  selectBackground,
  switchLayout,
  waitForDrawing,
} from './screen.ts'

const getLayout = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const getLayoutRow = (page: Page) => page.getByRole('group', { name: '모형/배치' })

async function countWheelListeners(page: Page) {
  const client = await page.context().newCDPSession(page)
  const { result } = await client.send('Runtime.evaluate', { expression: 'document.querySelector("canvas")' })
  const { listeners } = await client.send('DOMDebugger.getEventListeners', { objectId: result.objectId! })
  return listeners.filter(({ type }) => type === 'wheel').length
}

// 전체 보기는 도면의 1.1배를 화면에 담음
const FILLED = { left: expect.closeTo(0.045, 2), right: expect.closeTo(0.955, 2) }

// 엔진이 뒤늦게 자기 기준으로 다시 맞춘다면 맞췄을 만큼의 시간
const ENGINE_FIT_MS = 1000

test('배치로 열린 도면을 모형으로 바꿨다가 돌아와도 문자가 모두 보이고 화면이 처음과 같다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  const paper = await readScreen(page)
  expect(paper.background).toBe('255,255,255')
  expect(paper.black).toBeGreaterThan(5000)

  await switchLayout(page, '모형')
  const model = await readScreen(page)
  expect(model.background).toBe('0,0,0')
  expect(model.white).toBeGreaterThan(500)
  expect(model.text).toBeGreaterThan(5000)

  await switchLayout(page, 'Layout1')
  expect(await readScreen(page)).toEqual(paper)
  await switchLayout(page, '모형')
  expect(await readScreen(page)).toEqual(model)
  await expect(page.getByText('100%')).toBeVisible()
})

test('연 직후의 화면에 선 밖에 있는 문자까지 들어온다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  await page.waitForTimeout(ENGINE_FIT_MS)

  await expect(page.getByText('100%')).toBeVisible()
  const { left, top, right, bottom } = await readInkRange(page)
  expect(Math.min(left, top, 1 - right, 1 - bottom)).toBeGreaterThan(0.02)
  // 선만 있는 아래쪽 뷰포트의 폭과 높이는 200 x 120, 위쪽과 왼쪽의 문자까지 넣으면 228 x 182
  const { width, height } = await getBox(page, 'canvas')
  expect(((right - left) * width) / ((bottom - top) * height)).toBeCloseTo(228 / 182, 1)
})

test('처음 가는 배치도, 문자만 있는 배치도 문자까지 화면에 꽉 차게 나온다', async ({ page }) => {
  await openFixture(page, 'layouts.dxf')

  await switchLayout(page, 'A-201 정면도')
  await page.waitForTimeout(ENGINE_FIT_MS)
  expect(await readInkRange(page)).toMatchObject(FILLED)

  await switchLayout(page, 'A-101 1층 평면도')
  await page.waitForTimeout(ENGINE_FIT_MS)
  expect(await readInkRange(page)).toMatchObject(FILLED)
})

// 화면을 움직이는 장치가 하나 남을 때마다 확대 한 번에 마크업과 측정선을 한 번씩 더 그림
test('배경과 배치를 여러 번 바꿔도 휠을 듣는 장치가 늘지 않는다', async ({ page }) => {
  await openFixture(page, 'layouts.dxf')
  await switchLayout(page, '모형')
  const before = await countWheelListeners(page)
  await selectBackground(page, '흰색')
  await selectBackground(page, '검정')
  await switchLayout(page, 'A-201 정면도')
  await switchLayout(page, '모형')
  expect(await countWheelListeners(page)).toBe(before)
})

test('흰 배경에서는 흰색 문자가 검정으로, 흑백에서는 모든 선과 문자가 색 없이 보인다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  await switchLayout(page, '모형')
  const dark = await readScreen(page)

  await selectBackground(page, '흰색')
  const light = await readScreen(page)
  expect(light.background).toBe('255,255,255')
  expect(light.black).toBeGreaterThan(500)
  expect(light.line).toBeGreaterThan(500)

  await selectBackground(page, '흑백')
  const mono = await readScreen(page)
  expect(mono.background).toBe('255,255,255')
  expect(mono).toMatchObject({ line: 0, text: 0 })
  expect(mono.black).toBeGreaterThan(light.black + light.line)

  await selectBackground(page, '검정')
  expect(await readScreen(page)).toEqual(dark)
})

test('배경은 모형과 배치에 따로 남고, 앱을 다시 켜도 그대로다. 흑백은 남지 않는다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  await selectBackground(page, '검정')
  const paper = await readScreen(page)
  expect(paper.background).toBe('0,0,0')

  await switchLayout(page, '모형')
  await selectBackground(page, '흰색')
  const model = await readScreen(page)
  expect(model.background).toBe('255,255,255')

  await switchLayout(page, 'Layout1')
  await expect(getBackground(page)).toHaveValue('dark')
  expect(await readScreen(page)).toEqual(paper)

  await selectBackground(page, '흑백')
  await page.reload()
  await waitForDrawing(page)
  await expect(getBackground(page)).toHaveValue('dark')
  expect(await readScreen(page)).toEqual(paper)
  await switchLayout(page, '모형')
  await expect(getBackground(page)).toHaveValue('light')
  expect(await readScreen(page)).toEqual(model)
})

test('배치가 많으면 열린 배치가 보이게 줄이 밀려 있고, 나머지는 휠로 본다', async ({ page }) => {
  await openFixture(page, 'layouts.dxf')
  await expect(getLayout(page, 'Layout1')).toBeInViewport({ ratio: 1 })
  await expect(getLayout(page, '모형')).not.toBeInViewport()

  await getLayoutRow(page).hover()
  await page.mouse.wheel(0, -3000)
  await expect(getLayout(page, '모형')).toBeInViewport({ ratio: 1 })
  const canvas = await getBox(page, 'canvas')
  const layouts = await getBox(page, '[aria-label="모형/배치"]')
  expect(layouts.y).toBeGreaterThanOrEqual(canvas.bottom)
})

test('배치를 바꾸는 데 1초가 넘으면 바꾸는 중이라고 알린다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  // 다 그린 뒤 다음 프레임을 기다리므로, 프레임을 붙잡아 두면 큰 도면처럼 오래 걸림
  await page.evaluate(() => {
    const requestFrame = window.requestAnimationFrame.bind(window)
    const callbacks: FrameRequestCallback[] = []
    window.requestAnimationFrame = (callback) => callbacks.push(callback)
    window.addEventListener('resume-frames', () => {
      window.requestAnimationFrame = requestFrame
      for (const callback of callbacks) requestFrame(callback)
    })
  })
  await getLayout(page, '모형').click()

  const notice = page.getByText('배치를 바꾸는 중이에요')
  await page.waitForTimeout(500)
  expect(await notice.evaluate((element) => getComputedStyle(element).opacity)).toBe('0')
  await expect(notice).toHaveCSS('opacity', '1')
  await expect(page.getByText('100%')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('resume-frames')))
  await expect(notice).toHaveCount(0)
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('모형/배치 줄은 위 막대 아래에 있고, 배치가 많아도 줄만 옆으로 밀린다', async ({ page }) => {
    await openFixture(page, 'layouts.dxf')
    const title = await getBox(page, 'h1')
    const layouts = await getBox(page, '[aria-label="모형/배치"]')
    const canvas = await getBox(page, 'canvas')
    expect(layouts.y).toBeGreaterThanOrEqual(title.bottom)
    expect(layouts.bottom).toBeLessThanOrEqual(canvas.y)

    await expect(getLayout(page, 'Layout1')).toBeInViewport({ ratio: 1 })
    const client = await page.context().newCDPSession(page)
    const finger = { x: 100, y: layouts.y + layouts.height / 2, gestureSourceType: 'touch', speed: 5000 } as const
    await client.send('Input.synthesizeScrollGesture', { ...finger, xDistance: 2500 })
    await expect(getLayout(page, '모형')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)

    await getLayout(page, '모형').tap()
    await expect(getLayout(page, '모형')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(async () => (await readScreen(page)).background).toBe('0,0,0')
  })

  test('더 보기에서 배경을 바꾼다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await page.getByRole('button', { name: '더 보기' }).click()
    await page.getByRole('menuitemradio', { name: '흰색' }).click()
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect.poll(async () => (await readScreen(page)).background).toBe('255,255,255')
  })
})
