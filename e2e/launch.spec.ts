import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { readAppId } from './androidApp.ts'
import { waitForDrawing } from './screen.ts'

// scripts/buildAndroidApp.ts가 앱에 넣는 주소. 파일을 눌러 앱을 열면 이 주소가 열림
const OPENED_URL = '/?opened'
const NOT_RECEIVED = '파일을 받지 못했어요'

type Handle = { getFile: () => Promise<File> }
type Received = Window & { deliver?: (params: { files: Handle[] }) => void }

// PC 크롬에도 있는 launchQueue를 바꿔, 안드로이드 크롬이 받은 파일을 전달하는 것을 흉내 냄
async function openFromApp(page: Page) {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'launchQueue', {
      value: { setConsumer: (consumer: Received['deliver']) => Object.assign(window, { deliver: consumer }) },
    }),
  )
  await page.goto(OPENED_URL)
  await page.waitForFunction(() => (window as Received).deliver)
  // 크롬은 주소가 그대로인 화면에만 파일을 전달함
  await expect(page).toHaveURL(OPENED_URL)
}

test('안드로이드 앱에서 누른 도면은 바로 열리고, 뒤로 가면 목록을 거치지 않고 누른 앱으로 돌아간다', async ({
  page,
}) => {
  await openFromApp(page)
  const depth = await page.evaluate(() => history.length)
  await page.evaluate(
    (content) =>
      (window as Received).deliver?.({ files: [{ getFile: async () => new File([content], '1층 평면도.dxf') }] }),
    await readFile('src/test/fixtures/basic.dxf', 'utf8'),
  )
  await waitForDrawing(page)
  await expect(page.getByRole('heading', { name: '1층 평면도.dxf' })).toBeVisible()
  expect(await page.evaluate(() => history.length)).toBe(depth)
})

const FAILURES = [
  {
    name: '앱이 파일을 읽을 권한을 받지 못하면',
    deliver: (page: Page) => page.evaluate(() => (window as Received).deliver?.({ files: [] })),
  },
  {
    name: '전달받은 파일이 그사이에 지워졌으면',
    deliver: (page: Page) =>
      page.evaluate(() => (window as Received).deliver?.({ files: [{ getFile: () => Promise.reject(new Error()) }] })),
  },
]

for (const { name, deliver } of FAILURES) {
  test(`${name} 파일 열기로 열라고 한 번만 알린다`, async ({ page }) => {
    await openFromApp(page)
    await deliver(page)
    await expect(page.getByText(NOT_RECEIVED)).toBeVisible()
    await expect(page).toHaveURL('/')
  })
}

test('파일을 전달하지 못하는 크롬에서는 파일 열기로 열라고 알린다', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'launchQueue', { value: undefined }))
  await page.goto(OPENED_URL)
  await expect(page.getByText(NOT_RECEIVED)).toBeVisible()
  await expect(page).toHaveURL('/')
})

test('앱에서 주소창 없이 열리게 하는 파일이 앱의 이름과 함께 실린다', async ({ request }) => {
  const [{ target }] = await (await request.get('/.well-known/assetlinks.json')).json()
  expect(target.package_name).toBe(await readAppId())
})
