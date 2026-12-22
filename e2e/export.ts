import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { readPdf } from './pdf.ts'

type Range = '전체' | '현재 화면'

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

export const getMarkChoice = (page: Page) => page.getByRole('checkbox', { name: '마크업, 측정 표시 포함' })

export async function chooseMarks(page: Page, isIncluded: boolean) {
  await openExportMenu(page)
  await getMarkChoice(page).setChecked(isIncluded)
  await page.keyboard.press('Escape')
  await waitForClosedExportMenu(page)
}

async function saveRange(page: Page, range: Range, button: string) {
  await openExportMenu(page)
  await page.getByRole('button', { name: range, exact: true }).click()
  return download(page, () => page.getByRole('button', { name: button }).click())
}

export const saveImage = (page: Page, range: Range) => saveRange(page, range, '이미지 저장')

export async function savePdf(page: Page, range: Range) {
  const { name, content } = await saveRange(page, range, 'PDF 저장')
  return { name, ...readPdf(content) }
}
