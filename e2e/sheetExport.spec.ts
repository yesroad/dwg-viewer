import { expect, test } from '@playwright/test'
import { unzipSync } from 'fflate'
import { download, openExportMenu } from './export.ts'
import { drawMarkup, getSpot } from './markup.ts'
import { readPdf } from './pdf.ts'
import { openFixture, switchLayout } from './screen.ts'
import { countEdgeRed, expectSheetCount, getSheetChoice, openSheets } from './sheetExport.ts'

// 시험 도면의 도곽은 42000 x 29700(mm, A3를 1:100으로 그린 크기). 1:1로는 A0를 넘어 긴 변을 A0에 맞춤
const A0_LONG = (1189 / 25.4) * 72
const SHEET_RATIO = 42000 / 29700

test('도곽별은 도곽을 읽는 순서로 찾아 모두 고르고, PDF는 한 파일에 장마다 한 쪽으로 그 장만 담는다', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await openFixture(page, 'sheets.dxf')
  await openSheets(page)
  await expectSheetCount(page, 3, 3)
  await expect(page.getByRole('button', { name: /번째 장$/ })).toHaveCount(3)

  const loaded = requests.length
  const { name, content } = await download(page, () => page.getByRole('button', { name: 'PDF 저장' }).click())
  expect(name).toBe('sheets.pdf')
  const pdf = readPdf(content)
  expect(pdf.pageCount).toBe(3)
  for (const [, , width, height] of pdf.pageSizes) {
    expect(width).toBeCloseTo(A0_LONG, 1)
    expect(width / height).toBeCloseTo(SHEET_RATIO, 3)
  }
  // 장 이름은 문자를 외곽선으로 그려 넣은 것. 순서대로 한 번씩
  expect(pdf.texts.filter((text) => text.startsWith('평면도'))).toEqual(['평면도 1', '평면도 2', '평면도 3'])
  expect(requests.slice(loaded).every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true)
})

test('이미지는 고른 장마다 도곽에 꼭 맞춘 그림으로, 여러 장이면 ZIP 하나로 저장하고, 다시 열어도 고른 장을 기억한다', async ({
  page,
}) => {
  await openFixture(page, 'sheets.dxf')
  await openSheets(page)
  await getSheetChoice(page, 2).click()
  await expectSheetCount(page, 3, 2)
  const zip = await download(page, () => page.getByRole('button', { name: '이미지 저장' }).click())
  expect(zip.name).toBe('sheets.zip')
  const files = unzipSync(new Uint8Array(zip.content))
  expect(Object.keys(files)).toEqual(['sheets-1.png', 'sheets-3.png'])

  const edges = await countEdgeRed(page, Buffer.from(files['sheets-1.png']))
  expect(Math.max(edges.width, edges.height)).toBe(4000)
  expect(edges.width / edges.height).toBeCloseTo(SHEET_RATIO, 2)
  for (const side of [edges.left, edges.right, edges.top, edges.bottom]) expect(side).toBeGreaterThan(0.9)

  // 다시 열어도 고른 장은 그대로
  await openSheets(page)
  await expectSheetCount(page, 3, 2)
  await page.getByRole('button', { name: '모두 선택' }).click()
  await expectSheetCount(page, 3, 3)
  await page.getByRole('button', { name: '모두 해제' }).click()
  await expectSheetCount(page, 3, 0)
  await expect(page.getByRole('button', { name: '이미지 저장' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'PDF 저장' })).toBeDisabled()
  await getSheetChoice(page, 3).click()
  const single = await download(page, () => page.getByRole('button', { name: '이미지 저장' }).click())
  expect(single.name).toBe('sheets-3.png')
})

test('마크업은 그 마크업이 있는 장의 쪽에만 그림으로 들어가고, 수평선 하나만 있는 장도 빠뜨리지 않는다', async ({
  page,
}) => {
  await openFixture(page, 'sheets.dxf')
  const at = await getSpot(page)
  // 위 줄 오른쪽 장에 수평 화살표, 아래 줄 왼쪽 장에 사각형. 둘을 감싸는 범위에 드는 위 줄 왼쪽 장에는 넣지 않음
  await drawMarkup(page, '화살표', at(0.65, 0.2), at(0.85, 0.2))
  await drawMarkup(page, '사각형', at(0.15, 0.7), at(0.3, 0.85))
  await openSheets(page)
  const { content } = await download(page, () => page.getByRole('button', { name: 'PDF 저장' }).click())
  const pdf = readPdf(content)
  expect(pdf.pageCount).toBe(3)
  expect(pdf.layers).toContain('마크업')
  // 그림 하나는 색과 투명도로 두 개
  expect(pdf.images).toHaveLength(4)
})

test('도곽별로 둔 채 레이어를 끄고 다시 열면 장을 새로 찾는다', async ({ page }) => {
  await openFixture(page, 'sheets.dxf')
  await openSheets(page)
  await expectSheetCount(page, 3, 3)
  await page.keyboard.press('Escape')
  await page.getByRole('checkbox', { name: '벽체', exact: true }).uncheck()
  await openExportMenu(page)
  await expect(page.getByText('도곽을 찾지 못했어요.', { exact: false })).toBeVisible()
})

test('도곽을 찾지 못하면 이유와 할 일을 알리고, 배치에서는 도곽별을 두지 않는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await openSheets(page)
  await expect(page.getByText('도곽을 찾지 못했어요.', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: '이미지 저장' })).toBeDisabled()
  await page.keyboard.press('Escape')

  await switchLayout(page, 'Layout1')
  await openExportMenu(page)
  await expect(page.getByRole('button', { name: '도곽별', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '전체', exact: true })).toHaveAttribute('aria-pressed', 'true')
})
