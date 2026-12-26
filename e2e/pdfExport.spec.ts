import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { chooseMarks, savePdf } from './export.ts'
import { openFiles } from './library.ts'
import { drawMarks, drawMarkup, getSpot } from './markup.ts'
import { countPdfMarkColors } from './pdf.ts'
import { getBox, openFixture, selectBackground, switchLayout, waitForNextDrawing, zoomIn } from './screen.ts'

// paper.dxf의 Layout1에 적힌 용지(pt)
const A4_PORTRAIT = [0, 0, 595.2755905511812, 841.8897637795277]

// paper.dxf의 Layout1에서 뷰포트의 아래쪽 테두리와, 뷰포트에 비친 벽의 아래쪽 선(용지의 mm). 뷰포트 밖을 잘라 내는 경로도 같은 자리를 지나, 긋는 명령(S)까지 확인
const VIEWPORT_BORDER = '48.5 10 m 248.5 10 l\nS'
const WALL = '68.5 16.667 m 228.5 16.667 l\nS'

// 벽체 레이어의 색(빨강)으로 칠한 면. 글자는 세모로 나눠 f로, 면은 f*로 칠함
const RED_AREA = /1 0 0 rg\s+(?:[-\d.]+ [-\d.]+ [ml]\s+)+h\s+f\*/

// 용지의 가로세로 비율
const getPageRatio = ([, , width, height]: number[]) => width / height

test('PDF 부품은 저장할 때 불러오고, 문자를 외곽선으로 그린 한 쪽짜리 PDF를 바깥 요청 없이 만든다', async ({
  page,
  baseURL,
}) => {
  const requests: string[] = []
  const warnings: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  page.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text())
  })
  const pdfPartRequests = () => requests.filter((url) => url.includes('pdfRenderer'))
  await openFixture(page, 'texts.dxf')
  expect(pdfPartRequests()).toEqual([])

  const pdf = await savePdf(page, '전체')
  await expect(page.getByText('PDF를 저장했어요')).toBeVisible()
  expect(pdf.name).toBe('texts.pdf')
  expect(pdf.pageCount).toBe(1)
  expect(pdf.fontCount).toBe(0)
  expect(pdf.texts).toContain('사 무 실 -1')
  expect(pdf.images.length).toBe(0)
  expect(pdfPartRequests()).toHaveLength(1)
  expect(requests.filter((url) => url.startsWith('http') && new URL(url).origin !== baseURL)).toEqual([])
  // 엔진은 문자를 그리지 못해도 경고만 남기고 PDF를 만듦
  expect(warnings.filter((text) => text.includes('glyph'))).toEqual([])
})

// 벽체 레이어에 arrows.dxf는 화살촉, info.dxf는 파일이 없는 사진
test('화살촉은 칠하고, 그림 파일이 없는 자리는 화면처럼 테두리만 그려 아래 도면을 가리지 않는다', async ({ page }) => {
  await openFixture(page, 'arrows.dxf')
  expect((await savePdf(page, '전체')).text).toMatch(RED_AREA)

  await openFixture(page, 'info.dxf')
  const { text } = await savePdf(page, '전체')
  expect(text).toMatch(/3000 200 m\s[^h]*\sS\s/)
  expect(text).not.toMatch(RED_AREA)
})

// 가로로 긴 시험 도면과 화면의 비율이 달라, 용지의 비율로 어느 범위를 그렸는지 가려짐
test('모형의 현재 화면은 확대해서 보이는 곳을 화면과 같은 비율의 한 쪽으로 저장한다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const whole = getPageRatio((await savePdf(page, '전체')).pageSizes[0])

  await zoomIn(page)
  const canvas = await getBox(page, 'canvas')
  const seen = getPageRatio((await savePdf(page, '현재 화면')).pageSizes[0])
  expect(seen).toBeCloseTo(canvas.width / canvas.height, 2)
  expect(Math.abs(seen - whole)).toBeGreaterThan(0.3)
})

test('보는 배경이 흑백이면 흑백으로, 아니면 컬러로 저장한다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  expect((await savePdf(page, '전체')).text).toContain('1 0 0 RG')

  await selectBackground(page, '흑백')
  const mono = await savePdf(page, '전체')
  expect(mono.text).not.toContain('1 0 0 RG')
  expect(mono.text).toContain('0 0 0 RG')
})

test('마크업과 측정을 넣으면 흑백에서도 제 색의 그림으로 들어가고, 빼면 앞서 넣은 그림도 남지 않는다', async ({
  page,
}) => {
  await openFixture(page, 'texts.dxf')
  await drawMarks(page)
  await selectBackground(page, '흑백')
  const marked = await savePdf(page, '전체')
  expect(marked.layers).toContain('마크업')
  const colors = countPdfMarkColors(marked.images)
  expect(colors.orange).toBeGreaterThan(1000)
  expect(colors.blue).toBeGreaterThan(1000)

  await chooseMarks(page, false)
  const plain = await savePdf(page, '전체')
  expect(plain.images.length).toBe(0)
  expect(plain.layers).not.toContain('마크업')
})

test('배치는 범위와 상관없이 그 배치의 용지 한 장으로 저장하고, 마크업도 같은 자리에 넣는다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  await switchLayout(page, 'Layout1')
  const at = await getSpot(page)
  await drawMarkup(page, '사각형', at(0.2, 0.2), at(0.5, 0.5))
  const whole = await savePdf(page, '전체')
  expect(whole.pageSizes).toEqual([A4_PORTRAIT])
  const { orange } = countPdfMarkColors(whole.images)
  expect(orange).toBeGreaterThan(1000)

  await zoomIn(page)
  const seen = await savePdf(page, '현재 화면')
  expect(seen.pageSizes).toEqual([A4_PORTRAIT])
  const markRatio = countPdfMarkColors(seen.images).orange / orange
  expect(markRatio).toBeGreaterThan(0.8)
  expect(markRatio).toBeLessThan(1.25)
  expect(seen.imagePlacements).toHaveLength(1)
  seen.imagePlacements[0].forEach((value, index) => {
    expect(value).toBeCloseTo(whole.imagePlacements[0][index], 1)
  })
})

test('뷰포트의 테두리는 화면처럼, 출력하는 레이어에 있을 때만 PDF에 그린다', async ({ page }) => {
  await openFixture(page, 'paper.dxf')
  expect((await savePdf(page, '전체')).text).toContain(VIEWPORT_BORDER)

  // 뷰포트를 문자 레이어로 옮기고, 그 레이어는 출력하지 않게 바꾼 도면
  const content = readFileSync('src/test/fixtures/paper.dxf', 'utf8')
    .replace('\n문자\n 70\n0\n', '$&290\n0\n')
    .replaceAll('\n  8\n0\n100\nAcDbViewport\n', '\n  8\n문자\n100\nAcDbViewport\n')
  await openFiles(page, { name: '테두리 없음.dxf', content })
  await waitForNextDrawing(page, '테두리 없음.dxf')
  const { text } = await savePdf(page, '전체')
  expect(text).toContain(WALL)
  expect(text).not.toContain(VIEWPORT_BORDER)
})

test('레이어를 모두 꺼도 마크업은 PDF에 들어가고, 레이어 목록에는 새 레이어가 생기지 않는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const at = await getSpot(page)
  await drawMarkup(page, '사각형', at(0.1, 0.1), at(0.3, 0.3))
  await page.getByRole('button', { name: '전체 끄기' }).click()
  expect(countPdfMarkColors((await savePdf(page, '전체')).images).orange).toBeGreaterThan(1000)

  // 레이어를 켜고 끌 때 엔진의 레이어 목록을 다시 읽음
  await page.getByRole('button', { name: '전체 켜기' }).click()
  await expect(page.getByText('4개 중 4개 켜짐')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: '마크업', exact: true })).toHaveCount(0)
})
