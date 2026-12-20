import { expect, test } from '@playwright/test'
import {
  getCorners,
  getGuide,
  getMeasureButton,
  getMeasured,
  press,
  startMeasuring,
  startMeasuringByTouch,
} from './measure.ts'
import { getBox, openFixture } from './screen.ts'

// 엔진의 입력 패널에 있는 버튼
const PANEL = '.ml-mobile-cmd'

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('키보드 없이 엔진의 패널로 면적을 끝내고, 재는 동안에는 도구 막대를 숨긴다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    const canvas = await getBox(page, 'canvas')
    const [first, second, third, fourth] = await getCorners(page)
    await startMeasuringByTouch(page, '면적')
    await expect(getMeasureButton(page)).toBeHidden()
    expect(await getBox(page, 'canvas')).toEqual(canvas)

    const finishButton = page.locator(PANEL).getByRole('button', { name: '확인' })
    await page.touchscreen.tap(first.x, first.y)
    await expect(getGuide(page, '다음 점을 누르세요.')).toBeVisible()
    await page.touchscreen.tap(second.x, second.y)
    await expect(finishButton).toBeDisabled()
    await page.touchscreen.tap(third.x, third.y)
    await page.touchscreen.tap(fourth.x, fourth.y)
    await finishButton.tap()

    await expect(getMeasured(page)).toHaveText('면적288 ㎡87.12평')
    await expect(page.locator(PANEL)).toBeHidden()
    await expect(getMeasureButton(page)).toBeVisible()
  })

  test('패널에서 취소하면 세 점을 찍었어도 아무것도 남지 않는다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    const [first, second, third] = await getCorners(page)
    await startMeasuringByTouch(page, '면적')
    await page.touchscreen.tap(first.x, first.y)
    await page.touchscreen.tap(second.x, second.y)
    await page.touchscreen.tap(third.x, third.y)
    await expect(getMeasured(page)).toContainText('144 ㎡')
    await page.locator(PANEL).getByRole('button', { name: '취소' }).tap()
    await expect(getMeasureButton(page)).toBeVisible()
    await expect(getMeasured(page)).toHaveCount(0)
  })
})

test.describe('손가락으로 쓰는 넓은 화면', () => {
  test.use({ viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true })

  test('안내는 엔진의 패널에만 있고, 패널에 가리는 배치 탭은 숨긴다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    const modelTab = page.getByRole('button', { name: '모형', exact: true })
    await expect(modelTab).toBeVisible()
    await startMeasuringByTouch(page, '거리')
    await expect(page.locator(PANEL)).toContainText('첫 번째 점을 누르세요.')
    await expect(page.getByText('측정: 거리').locator('visible=true')).toHaveCount(0)
    await expect(modelTab).toBeHidden()
    await page.locator(PANEL).getByRole('button', { name: '취소' }).tap()
    await expect(modelTab).toBeVisible()
  })
})

test.describe('폭이 좁은 PC 창', () => {
  test.use({ viewport: { width: 1000, height: 800 } })

  test('아래 도구 막대 자리에서 안내와 완료 버튼을 쓴다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    const [first, second, third] = await getCorners(page)
    await startMeasuring(page, '면적')
    await expect(page.locator(PANEL)).toBeHidden()
    await expect(getMeasureButton(page)).toBeHidden()
    await press(page, first)
    await press(page, second)
    await press(page, third)
    await page.getByRole('button', { name: /^완료/ }).click()
    await expect(getMeasured(page)).toHaveText('면적144 ㎡43.56평')
    await expect(getMeasureButton(page)).toBeVisible()
  })
})
