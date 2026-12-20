import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { download, openExportMenu, saveImage, waitForClosedExportMenu } from './export.ts'
import { addFolder, enterFolder, openFiles, openRowMenu } from './library.ts'
import { getCorners, getMeasured, press, startMeasuring } from './measure.ts'
import { readInk, readScreen, waitForDrawing } from './screen.ts'

// 알림이 저절로 닫히는 4초보다 넉넉한 시간
const TOAST_GONE_MS = 10_000

test('도면을 열어 폴더로 옮기고, 레이어를 끄고, 거리를 잰 뒤 이미지와 원본 파일을 저장하는 동안 바깥으로 나가는 요청이 없다', async ({
  page,
  baseURL,
}) => {
  const externalRequests: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (url.startsWith('http') && new URL(url).origin !== baseURL) externalRequests.push(url)
  })

  await page.goto('/')
  await addFolder(page, '현장')
  await openFiles(page, 'texts.dxf')
  await waitForDrawing(page)

  await openRowMenu(page, 'texts.dxf', '폴더로 이동')
  await page.getByRole('dialog', { name: '이동할 위치' }).getByRole('button', { name: '현장' }).click()
  const moved = page.getByText('도면을 옮겼어요')
  await expect(moved).toBeVisible()
  await enterFolder(page, '현장')
  await page.getByRole('link', { name: /texts\.dxf/ }).click()
  await expect(page.getByRole('heading', { name: 'texts.dxf' })).toBeVisible()
  // 도면 위에 뜬 알림이 테두리를 읽는 화면에 섞이지 않게 사라질 때까지 기다림
  await expect(moved).toHaveCount(0, { timeout: TOAST_GONE_MS })

  const { text: shownText } = await readScreen(page)
  await page.getByRole('checkbox', { name: '문자', exact: true }).uncheck()
  await expect.poll(async () => (await readScreen(page)).text).toBeLessThan(shownText)

  const [from, , to] = await getCorners(page)
  await startMeasuring(page, '거리')
  await press(page, from)
  await press(page, to)
  await expect(getMeasured(page)).toContainText('26,832.8 mm')

  const image = await saveImage(page, '전체')
  expect(image.name).toBe('texts.png')
  const { width, height } = await readInk(page, image.content)
  expect(Math.max(width, height)).toBe(4000)
  await waitForClosedExportMenu(page)

  await openExportMenu(page)
  const original = await download(page, () => page.getByRole('button', { name: '원본 파일 저장' }).click())
  expect(original).toEqual({ name: 'texts.dxf', content: await readFile('src/test/fixtures/texts.dxf') })
  await expect(page.getByText('원본 파일을 저장했어요')).toBeVisible()
  expect(externalRequests).toEqual([])
})
