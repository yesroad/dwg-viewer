import type { Page } from '@playwright/test'
import { download } from './export.ts'
import { getSettings } from './settings.ts'

export const getImportDialog = (page: Page) => page.getByRole('alertdialog', { name: '백업을 가져올까요?' })
export const getImportButton = (page: Page) =>
  getImportDialog(page).getByRole('button', { name: '가져오기', exact: true })

export const saveBackup = (page: Page) =>
  download(page, () => getSettings(page).getByRole('button', { name: '백업 저장' }).click())

export async function chooseBackup(page: Page, { name, content }: { name: string; content: Buffer }) {
  await page
    .getByLabel('백업 파일', { exact: true })
    .setInputFiles({ name, mimeType: 'application/zip', buffer: content })
}

// 저장소에 든 것 모두. 파일과 썸네일의 바이트는 숫자를 이은 글로 바꿔 견줌
export function readLibrary(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('cad-util')
      request.onsuccess = () => resolve(request.result)
    })
    const getAll = <T>(store: string) =>
      new Promise<T[]>((resolve) => {
        const request = db.transaction(store).objectStore(store).getAll()
        request.onsuccess = () => resolve(request.result)
      })
    const drawings = await getAll<{ thumbnail: ArrayBuffer | null }>('files')
    const contents = await getAll<ArrayBuffer>('contents')
    const settings = await getAll<{ name: string }>('settings')
    const result = {
      files: drawings,
      bytes: [...drawings.map(({ thumbnail }) => thumbnail ?? new ArrayBuffer()), ...contents].map((bytes) =>
        new Uint8Array(bytes).join(),
      ),
      folders: await getAll<{ name: string }>('folders'),
      annotations: await getAll<{ markups: unknown[]; measurements: unknown[] }>('annotations'),
      settings: settings.filter(({ name }) => name !== 'lastBackupAt'),
    }
    db.close()
    return result
  })
}
