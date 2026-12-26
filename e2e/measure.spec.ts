import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { getOpenButton } from './fullView.ts'
import { openFiles } from './library.ts'
import {
  getCorners,
  getGuide,
  getMeasureButton,
  getMeasured,
  getMeasureMenu,
  NEAR,
  press,
  startMeasuring,
} from './measure.ts'
import { getBox, hasMeasureLine, openFixture, waitForDrawing } from './screen.ts'

test('M으로 열어 끝점 가까이를 누르면 끝점에 붙고, 값이 mm와 가로세로 차이로 보인다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [from, , to] = await getCorners(page)
  await page.keyboard.press('m')
  await expect(getMeasureMenu(page)).toContainText('측정값은 참고용이에요.')
  await expect(getMeasureMenu(page).getByRole('button', { name: /^거리/ })).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(getGuide(page, '첫 번째 점을 누르세요.')).toBeVisible()
  await expect(getMeasureButton(page)).toBeDisabled()
  await press(page, from)
  await expect(getGuide(page, '두 번째 점을 누르세요.')).toBeVisible()
  await press(page, to)

  await expect(getMeasured(page)).toHaveText('거리26,832.8 mmΔX 24,000ΔY -12,000')
  await expect(getMeasureButton(page)).toBeEnabled()
  // 엔진이 제 단위로 적는 라벨과 좌표 입력 칸
  await expect(page.locator('.ml-html-badge:visible, .ml-floating-input:visible')).toHaveCount(0)
})

test('면적은 Enter로 끝내고, 단위를 바꾸면 ㎡와 평을 다시 계산한다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third, fourth] = await getCorners(page)
  await startMeasuring(page, '면적')
  const finishButton = page.getByRole('button', { name: /^완료/ })
  await press(page, first)
  await press(page, second)
  await expect(finishButton).toBeDisabled()
  await press(page, third)
  await expect(finishButton).toBeEnabled()
  await press(page, fourth)
  await page.keyboard.press('Enter')

  await expect(getMeasured(page)).toHaveText('면적288 ㎡87.12평')
  await getMeasureButton(page).click()
  await page.getByRole('button', { name: 'cm', exact: true }).click()
  await expect(getMeasured(page)).toHaveText('면적28,800 ㎡8,712평')
})

test('재는 중에는 도움말과 도면만 보기가 꺼지고, F나 M을 눌러도 이어서 재며, Esc로 취소하면 아무것도 남지 않는다', async ({
  page,
}) => {
  await openFixture(page, 'texts.dxf')
  const helpButton = page.locator('main').getByRole('button', { name: '도움말' }).locator('visible=true')
  const [first, second, third] = await getCorners(page)
  await startMeasuring(page, '면적')
  await expect(helpButton).toBeDisabled()
  await expect(getOpenButton(page)).toBeDisabled()
  await press(page, first)
  await press(page, second)
  await page.keyboard.press('f')
  await page.keyboard.press('m')
  await expect(getMeasureMenu(page)).toHaveCount(0)
  await press(page, third)
  await expect(getMeasured(page)).toContainText('144 ㎡')

  await page.keyboard.press('Escape')
  await expect(getMeasureButton(page)).toBeEnabled()
  await expect(helpButton).toBeEnabled()
  await expect(getOpenButton(page)).toBeEnabled()
  await expect(getMeasured(page)).toHaveCount(0)
  expect(await hasMeasureLine(page, (first.x + second.x) / 2, first.y + NEAR)).toBe(false)
})

test('객체 스냅을 끄면 누른 자리를 그대로 잰다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [from, to] = await getCorners(page)
  await getMeasureButton(page).click()
  await page.getByRole('checkbox', { name: '객체 스냅' }).uncheck()
  await page.keyboard.press('Escape')
  await startMeasuring(page, '거리')
  await press(page, from)
  await press(page, { x: to.x, y: to.y - NEAR })
  await expect(getMeasured(page)).not.toContainText('ΔY 0')
})

test('직교 모드를 켠 채 저장한 도면에서도 비스듬한 거리를 그대로 잰다', async ({ page }) => {
  const content = readFileSync('src/test/fixtures/texts.dxf', 'utf8').replace(
    '$HANDSEED',
    '$ORTHOMODE\n 70\n1\n 9\n$HANDSEED',
  )
  await page.goto('/')
  await openFiles(page, { name: '직교.dxf', content })
  await waitForDrawing(page)
  const [from, , to] = await getCorners(page)
  await startMeasuring(page, '거리')
  await press(page, from)
  await press(page, to)
  await expect(getMeasured(page)).toContainText('26,832.8 mm')
})

test('새로 재면 앞에 잰 것이 지워지고, 지우기 버튼으로 모두 지운다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third] = await getCorners(page)
  // 대각선에서 글자가 없는 자리
  const onLine = {
    x: first.x - NEAR + (third.x - first.x) * 0.35,
    y: first.y + NEAR + (third.y - first.y - NEAR * 2) * 0.35,
  }
  await startMeasuring(page, '거리')
  await press(page, first)
  await press(page, third)
  await expect(getMeasured(page)).toContainText('26,832.8 mm')
  expect(await hasMeasureLine(page, onLine.x, onLine.y)).toBe(true)

  // 잰 선을 눌러도 객체처럼 골라지지 않음
  await press(page, onLine)
  await expect(page.locator('.ml-html-grip:visible')).toHaveCount(0)

  await startMeasuring(page, '거리')
  await expect(getMeasured(page)).toContainText('26,832.8 mm')
  await press(page, second)
  await expect(getMeasured(page)).toHaveCount(0)
  expect(await hasMeasureLine(page, onLine.x, onLine.y)).toBe(false)
  await press(page, third)
  await expect(getMeasured(page)).toContainText('12,000 mm')

  await page.getByRole('button', { name: '측정 지우기' }).click()
  await expect(getMeasured(page)).toHaveCount(0)
})

test('앞의 선을 가로지르는 자리를 누르면 끝내지 않고 다시 받는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third, fourth] = await getCorners(page)
  await startMeasuring(page, '면적')
  await press(page, first)
  await press(page, third)
  await press(page, second)
  await press(page, fourth)
  await expect(getGuide(page, '선이 엇갈려요. 다른 곳을 누르세요.')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(getMeasured(page)).toHaveText('면적144 ㎡43.56평')
})

test('마지막 점과 첫 점을 이은 선이 엇갈리면 값 대신 이유를 보여 준다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const [first, second, third, fourth] = await getCorners(page)
  await startMeasuring(page, '면적')
  await press(page, first)
  await press(page, second)
  await press(page, fourth)
  await press(page, third)
  await page.keyboard.press('Enter')
  await expect(getMeasured(page)).toHaveText('면적선이 엇갈려 잴 수 없어요')
})

test.describe('창이 좁은 PC', () => {
  test.use({ viewport: { width: 520, height: 760 } })

  test('손가락으로 쓰는 안내 없이 바로 잰다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    const { x, y, width, height } = await getBox(page, 'canvas')
    await startMeasuring(page, '거리')
    await press(page, { x: x + width * 0.3, y: y + height * 0.4 })
    await press(page, { x: x + width * 0.7, y: y + height * 0.4 })
    await expect(getMeasured(page)).toBeVisible()
  })
})
