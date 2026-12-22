import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { download, openExportMenu, saveImage, waitForClosedExportMenu } from './export.ts'
import { openRowMenu } from './library.ts'
import { getBox, openFixture, readInk, readInkRange, zoomIn } from './screen.ts'

type SharedFile = { name: string; type: string; size: number }

declare global {
  interface Window {
    sharedFiles: SharedFile[]
  }
}

const getShared = (page: Page) => page.evaluate(() => window.sharedFiles)
const readFixture = (name: string) => readFile(`src/test/fixtures/${name}`)

for (const fileName of ['basic.dxf', 'paper.dxf']) {
  test(`${fileName}를 확대해 둔 채 전체를 저장해도 처음 화면에서 저장한 것과 같다`, async ({ page }) => {
    await openFixture(page, fileName)
    const before = await saveImage(page, '전체')
    expect(before.name).toBe(fileName.replace('.dxf', '.png'))
    const { width, height, left, right } = await readInk(page, before.content)
    expect(Math.max(width, height)).toBe(4000)
    expect(left).toBeCloseTo(0.02, 2)
    expect(right).toBeCloseTo(0.98, 2)

    await zoomIn(page)
    const after = await readInk(page, (await saveImage(page, '전체')).content)
    expect(after.width).toBe(width)
    expect(after.height).toBe(height)
    expect(after.left).toBeCloseTo(left, 2)
    expect(after.right).toBeCloseTo(right, 2)
  })
}

test('현재 화면을 저장하면 확대해서 보이는 곳만 나온다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await zoomIn(page)
  const canvas = await getBox(page, 'canvas')
  const seen = await readInkRange(page)

  const image = await readInk(page, (await saveImage(page, '현재 화면')).content)
  expect(Math.max(image.width, image.height)).toBe(4000)
  expect(image.width / image.height).toBeCloseTo(canvas.width / canvas.height, 2)
  for (const side of ['left', 'top', 'right', 'bottom'] as const) expect(image[side]).toBeCloseTo(seen[side], 2)
})

test('원본 파일은 뷰어와 목록 어느 쪽에서 저장해도 받은 파일과 이름과 내용이 같다', async ({ page }) => {
  await openFixture(page, 'info.dxf')
  const original = { name: 'info.dxf', content: await readFixture('info.dxf') }

  await openExportMenu(page)
  expect(await download(page, () => page.getByRole('button', { name: '원본 파일 저장' }).click())).toEqual(original)
  await expect(page.getByText('원본 파일을 저장했어요')).toBeVisible()
  await waitForClosedExportMenu(page)
  expect(await download(page, () => openRowMenu(page, 'info.dxf', '원본 파일 저장'))).toEqual(original)
})

test('다른 창에서 지운 도면을 목록에서 저장하면 파일 대신 알림이 뜬다', async ({ page, context }) => {
  await openFixture(page, 'basic.dxf')
  await page.goto('/')
  await page.getByRole('button', { name: 'basic.dxf 메뉴' }).waitFor()
  const otherWindow = await context.newPage()
  await otherWindow.goto('/')
  await openRowMenu(otherWindow, 'basic.dxf', '목록에서 삭제')
  await otherWindow.getByRole('button', { name: '삭제', exact: true }).click()
  await expect(otherWindow.getByText('도면을 목록에서 삭제했어요')).toBeVisible()

  await openRowMenu(page, 'basic.dxf', '원본 파일 저장')
  await expect(page.getByText('목록이 바뀌었어요')).toBeVisible()
})

test('크롬에서는 이미지와 PDF만 공유할 수 있고 원본 파일에는 저장만 보인다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await openExportMenu(page)
  await expect(page.getByRole('button', { name: '이미지 공유' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'PDF 공유' })).toBeVisible()
  await expect(page.getByRole('button', { name: '원본 파일 저장' })).toBeVisible()
  await expect(page.getByRole('button', { name: '원본 파일 공유' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await waitForClosedExportMenu(page)

  await page.getByRole('button', { name: 'basic.dxf 메뉴' }).click()
  await expect(page.getByRole('button', { name: '원본 파일 저장' })).toBeVisible()
  await expect(page.getByRole('button', { name: '원본 파일 공유' })).toHaveCount(0)
})

test('공유 창이 없는 브라우저에서는 저장만 보인다', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, 'canShare'))
  await openFixture(page, 'basic.dxf')
  await openExportMenu(page)
  await expect(page.getByRole('button', { name: '이미지 저장' })).toBeVisible()
  await expect(page.getByRole('button', { name: /공유$/ })).toHaveCount(0)
})

test.describe('어떤 파일이든 공유되는 휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  // 시험에는 크롬을 쓰므로 크롬 계열임을 알리는 값을 지우고, 공유 창에 넘긴 파일만 적어 둠
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, 'userAgentData')
      window.sharedFiles = []
      navigator.canShare = () => true
      navigator.share = (data) => {
        const files = data?.files ?? []
        window.sharedFiles.push(...files.map(({ name, type, size }) => ({ name, type, size })))
        return Promise.resolve()
      }
    })
  })

  test('이미지, PDF, 원본 파일을 공유 창에 넘긴다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await openExportMenu(page)
    await page.getByRole('button', { name: '원본 파일 공유' }).tap()
    const { length: size } = await readFixture('basic.dxf')
    expect(await getShared(page)).toEqual([{ name: 'basic.dxf', type: 'application/octet-stream', size }])

    await openExportMenu(page)
    await page.getByRole('button', { name: '이미지 공유' }).tap()
    await expect.poll(async () => (await getShared(page)).at(1)).toMatchObject({ name: 'basic.png', type: 'image/png' })

    await openExportMenu(page)
    await page.getByRole('button', { name: 'PDF 공유' }).tap()
    await expect
      .poll(async () => (await getShared(page)).at(2))
      .toMatchObject({ name: 'basic.pdf', type: 'application/pdf' })

    await page.getByRole('button', { name: '도면 목록' }).tap()
    await openRowMenu(page, 'basic.dxf', '원본 파일 공유')
    expect((await getShared(page)).at(3)).toMatchObject({ name: 'basic.dxf', size })
  })

  test('이미지가 늦게 나와 공유 창을 바로 열 수 없으면 한 번 더 누르게 한다', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'userActivation', { value: { isActive: false } })
    })
    await openFixture(page, 'basic.dxf')
    await openExportMenu(page)
    await page.getByRole('button', { name: '이미지 공유' }).tap()
    await expect(page.getByText('공유할 이미지를 준비했어요')).toBeVisible()
    expect(await getShared(page)).toEqual([])

    await page.getByRole('button', { name: '공유', exact: true }).tap()
    expect(await getShared(page)).toMatchObject([{ name: 'basic.png' }])
  })

  // 아이폰의 홈 화면 앱은 내려받기 대신 미리 보기를 열기 때문
  test('홈 화면 앱에서는 저장을 눌러도 공유 창을 연다', async ({ page }) => {
    await page.addInitScript(() => Object.assign(navigator, { standalone: true }))
    await openFixture(page, 'basic.dxf')
    await openExportMenu(page)
    await page.getByRole('button', { name: '원본 파일 저장' }).tap()
    await openExportMenu(page)
    await page.getByRole('button', { name: '이미지 저장' }).tap()
    await expect.poll(async () => (await getShared(page)).map(({ name }) => name)).toEqual(['basic.dxf', 'basic.png'])

    await page.getByRole('button', { name: '도면 목록' }).tap()
    await openRowMenu(page, 'basic.dxf', '원본 파일 저장')
    expect((await getShared(page)).at(2)).toMatchObject({ name: 'basic.dxf' })
    await expect(page.getByText(/저장했어요$/)).toHaveCount(0)
  })

  test('도곽별 이미지는 고른 장을 이미지 여러 장 그대로 공유 창에 넘긴다', async ({ page }) => {
    await openFixture(page, 'sheets.dxf')
    await openExportMenu(page)
    await page.getByRole('button', { name: '도곽별', exact: true }).tap()
    await page.getByRole('button', { name: '이미지 공유' }).tap()
    await expect
      .poll(async () => (await getShared(page)).map(({ name }) => name))
      .toEqual(['sheets-1.png', 'sheets-2.png', 'sheets-3.png'])
  })

  test('공유 창을 열지 못하면 저장해서 보내라고 알린다', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.share = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
    })
    await openFixture(page, 'basic.dxf')
    await openExportMenu(page)
    await page.getByRole('button', { name: '원본 파일 공유' }).tap()
    await expect(page.getByText('저장한 뒤 보낼 앱에서 그 파일을 골라 주세요.')).toBeVisible()
  })
})
