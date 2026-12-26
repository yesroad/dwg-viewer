import { expect, type Page } from '@playwright/test'
import { mapInOrder } from '../src/utils/inOrder.ts'
import { readFrame } from './screen.ts'

type Spot = { x: number; y: number }
type Kind = '거리' | '연속 거리' | '면적'

// 객체 스냅이 붙는 20px보다 짧은 거리
export const NEAR = 8

// 휴대폰에서 점을 받는 동안 뜨는 엔진의 입력 패널. 떠 있어도 높이가 0인 바깥 상자(.ml-mobile-cmd) 대신 안쪽 상자
export const PANEL = '.ml-mobile-cmd-panel'

export const getMeasureButton = (page: Page) => page.getByRole('button', { name: '측정', exact: true })
export const getMeasureMenu = (page: Page) => page.getByRole('dialog', { name: '측정' })
export const getMeasured = (page: Page) => page.getByRole('status', { name: '측정값' })

// 같은 안내가 엔진의 숨은 명령줄에도 들어가 있어 보이는 것만 고름
export const getGuide = (page: Page, text: string) => page.getByText(text, { exact: true }).locator('visible=true')

export async function press(page: Page, { x, y }: Spot) {
  await page.mouse.click(x, y)
}

export async function pressAll(page: Page, spots: readonly Spot[]) {
  await mapInOrder(spots, (spot) => press(page, spot))
}

// 시험 도면의 테두리 네 모서리에서 조금 벗어난 자리. 왼쪽 위부터 시계 방향
export async function getCorners(page: Page) {
  const { left, top, right, bottom } = await readFrame(page)
  return [
    { x: left + NEAR, y: top - NEAR },
    { x: right + NEAR, y: top - NEAR },
    { x: right + NEAR, y: bottom + NEAR },
    { x: left + NEAR, y: bottom + NEAR },
  ] as const
}

export async function startMeasuring(page: Page, kind: Kind) {
  await getMeasureButton(page).click()
  await getMeasureMenu(page)
    .getByRole('button', { name: new RegExp(`^${kind}`) })
    .click()
  // 닫히는 동안에는 단축키를 메뉴가 먼저 받음
  await expect(getMeasureMenu(page)).toHaveCount(0)
  await expect(getGuide(page, '첫 번째 점을 누르세요.')).toBeVisible()
}

// 손가락으로 처음 잴 때 뜨는 안내까지 닫음
export async function startMeasuringByTouch(page: Page, kind: Kind) {
  await startMeasuring(page, kind)
  const tutorial = page.getByRole('dialog', { name: '점을 정확하게 찍으려면' })
  await tutorial.getByRole('button', { name: '확인' }).tap()
  await expect(tutorial).toHaveCount(0)
}
