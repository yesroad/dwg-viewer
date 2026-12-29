import { expect, test, type Page } from '@playwright/test'
import { openFixture, readFrame, readPixels } from './screen.ts'

// clipped.dxf의 폭. 폭이 2000인 블록을 두 곳에 놓고 왼쪽 절반만 남게 자른 도면
const DRAWING_WIDTH = 6000
// 하나는 도면에 바로, 하나는 다른 블록에 넣어 놓은 자리
const KEPT_HALVES = [500, 3500]
const CUT_HALVES = [1500, 4500]

// 폭이 1000인 자리마다, 자르는 선과 도면의 테두리를 뺀 안쪽
async function readHalves(page: Page, starts: number[]) {
  const { left, top, right, bottom } = await readFrame(page)
  const scale = (right - left) / DRAWING_WIDTH
  return Promise.all(
    starts.map(async (start) => {
      const x = left + (start + 50) * scale
      const clip = { x, y: top + 10, width: 900 * scale, height: bottom - top - 20 }
      return readPixels(page, await page.screenshot({ clip }))
    }),
  )
}

test('잘라 보기를 한 블록은 다른 블록 안에 있어도 남긴 범위의 선과 문자만 제자리에 보인다', async ({ page }) => {
  await openFixture(page, 'clipped.dxf')

  for (const { line, text } of await readHalves(page, KEPT_HALVES)) {
    expect(line).toBeGreaterThan(50)
    expect(text).toBeGreaterThan(200)
  }
  for (const cut of await readHalves(page, CUT_HALVES)) expect(cut).toMatchObject({ line: 0, text: 0 })
})
