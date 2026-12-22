import type { Page } from '@playwright/test'

type NewFile = { name: string; content: string | Buffer }

export const OPENABLE_FORMATS_TEXT = process.env.PDF_VIEW === 'on' ? 'DWG, DXF, PDF' : 'DWG, DXF'

export async function openFiles(page: Page, ...files: (string | NewFile)[]) {
  const input = page.locator('input[type="file"]')
  const fixtures = files.filter((file) => typeof file === 'string')
  if (fixtures.length > 0) {
    await input.setInputFiles(fixtures.map((name) => `src/test/fixtures/${name}`))
    return
  }
  const newFiles = files.filter((file) => typeof file !== 'string')
  await input.setInputFiles(newFiles.map(({ name, content }) => ({ name, mimeType: '', buffer: Buffer.from(content) })))
}

export async function addFolder(page: Page, name: string) {
  await page.getByRole('button', { name: '새 폴더', exact: true }).click()
  await page.getByRole('textbox', { name: '폴더 이름' }).fill(name)
  await page.getByRole('button', { name: '만들기' }).click()
  await page.getByRole('dialog', { name: '새 폴더', exact: true }).waitFor({ state: 'detached' })
}

export function getFolderRow(page: Page, name: string) {
  return page.getByRole('button', { name: new RegExp(`^${name} (?!폴더 메뉴)`) })
}

export async function enterFolder(page: Page, name: string) {
  await getFolderRow(page, name).click()
  await page.getByRole('button', { name: '상위 폴더' }).waitFor()
}

export async function openRowMenu(page: Page, name: string, item: string) {
  await page.getByRole('button', { name: `${name} 메뉴` }).click()
  await page.getByRole('button', { name: item }).click()
}

// 뷰어가 남기는 값을 흉내 내려고 저장소에 직접 기록
export async function changeStoredDrawing(
  page: Page,
  name: string,
  values: { openFailure: 'damaged' } | { thumbnail: 'image' } | { format: 'pdf' },
) {
  await page.evaluate(
    async ([targetName, changed]) => {
      const canvas = new OffscreenCanvas(30, 20)
      canvas.getContext('2d')?.fillRect(0, 0, 30, 20)
      const image = await canvas.convertToBlob()
      const result = 'thumbnail' in changed ? { thumbnail: await image.arrayBuffer() } : changed

      const opening = indexedDB.open('cad-util')
      await new Promise((resolve) => opening.addEventListener('success', resolve))
      const store = opening.result.transaction('files', 'readwrite').objectStore('files')
      const reading = store.getAll()
      await new Promise((resolve) => reading.addEventListener('success', resolve))
      const drawing = reading.result.find(({ name: drawingName }) => drawingName === targetName)
      const writing = store.put({ ...drawing, ...result })
      await new Promise((resolve) => writing.addEventListener('success', resolve))
      opening.result.close()
    },
    [name, values] as const,
  )
  await page.reload()
}
