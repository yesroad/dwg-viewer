import { expect, test } from '@playwright/test'
import { changeStoredDrawing, openFiles } from './library.ts'
import { A4, createPdf } from './pdfFile.ts'
import { openFixture } from './screen.ts'

test('PDF를 고르면 열 수 없다고 알리고, 도움말에도 PDF 보기가 없다', async ({ page }) => {
  await page.goto('/')
  await openFiles(page, { name: '평면도.pdf', content: createPdf([A4]) })
  await expect(page.getByText('DWG, DXF 파일만 열 수 있어요.')).toBeVisible()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: '도움말' }).locator('visible=true').click()
  const help = page.getByRole('dialog', { name: '도움말' })
  await expect(help.getByRole('button', { name: /^도면 보기/ })).toBeVisible()
  await expect(help.getByRole('button', { name: /PDF 보기/ })).toHaveCount(0)
})

test('오프라인 저장 목록에 PDF를 여는 부품이 없다', async ({ request }) => {
  const worker = await (await request.get('/sw.js')).text()
  expect(worker).toContain('DrawingViewer-')
  expect(worker).not.toMatch(/PdfViewer-|pdf\.worker|\.bcmap|\.pfb|openjpeg|jbig2/)
})

test('켠 동안 넣은 PDF는 목록에 남고, 열면 열 수 없다고 알린다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  await changeStoredDrawing(page, 'basic.dxf', { format: 'pdf' })
  await expect(page.getByText('파일을 열 수 없어요')).toBeVisible()
  await expect(page.getByText('DWG나 DXF 형식의 내용이 아니에요.')).toBeVisible()
  await expect(page.getByRole('link', { name: /basic\.dxf/ })).toBeVisible()
})
