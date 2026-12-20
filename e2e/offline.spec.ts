import { expect, test } from '@playwright/test'
import { openFiles } from './library.ts'
import { openFixture } from './screen.ts'

test('한 번 연 뒤에는 인터넷이 없어도 화면과 도면이 열린다', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  await context.setOffline(true)

  await openFixture(page, 'basic.dxf')

  const wasm = page.waitForResponse('**/workers/libredwg-web.wasm')
  await openFiles(page, { name: '받다가 끊긴 도면.dwg', content: 'AC1032 도면이 아닌 내용' })
  expect((await wasm).ok()).toBe(true)
})
