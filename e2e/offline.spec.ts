import { expect, test } from '@playwright/test'

test('한 번 연 뒤에는 인터넷이 없어도 화면과 도면이 열린다', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  await context.setOffline(true)

  await page.goto('/spike')
  await page.getByLabel('파일 열기').setInputFiles('src/test/fixtures/basic.dxf')
  await expect(page.getByText('도면을 열었어요')).toBeVisible()

  const wasm = page.waitForResponse('**/workers/libredwg-web.wasm')
  await page.getByLabel('파일 열기').setInputFiles({
    name: 'broken.dwg',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('도면이 아닌 내용'),
  })
  expect((await wasm).ok()).toBe(true)
})
