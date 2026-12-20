import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'

export async function download(page: Page, press: () => Promise<void>) {
  const [file] = await Promise.all([page.waitForEvent('download'), press()])
  return { name: file.suggestedFilename(), content: await readFile(await file.path()) }
}

export async function openExportMenu(page: Page) {
  await page.getByRole('button', { name: '내보내기' }).locator('visible=true').click()
}

export async function waitForClosedExportMenu(page: Page) {
  await page.getByRole('dialog', { name: '내보내기' }).waitFor({ state: 'detached' })
}

export async function saveImage(page: Page, range: '전체' | '현재 화면') {
  await openExportMenu(page)
  await page.getByRole('button', { name: range, exact: true }).click()
  return download(page, () => page.getByRole('button', { name: '이미지 저장' }).click())
}
