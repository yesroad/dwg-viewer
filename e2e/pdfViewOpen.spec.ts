import { readLibrary } from './backup.ts'
import { openFiles } from './library.ts'
import { A4, createPdf, THREE_PAGES } from './pdfFile.ts'
import { expect, expectFittedPage, expectPage, getPasswordDialog, openPdf, test, waitForPage } from './pdfView.ts'

test('비밀번호가 틀리면 다시 묻고, 취소해도 다시 넣을 수 있고, 기기에 비밀번호와 썸네일을 남기지 않는다', async ({
  page,
}) => {
  await openPdf(page, '잠근 도면.pdf', createPdf([{ ...A4, texts: ['사무실'] }], '1234'))
  const dialog = getPasswordDialog(page)
  const field = dialog.getByLabel('PDF 비밀번호')
  await expect(field).toBeFocused()
  await page.keyboard.type('0000')
  await dialog.getByRole('button', { name: '열기' }).click()
  await expect(dialog).toContainText('비밀번호가 맞지 않아요. 다시 입력해 주세요.')
  // 틀린 글자를 지우지 않고 바로 이어서 칠 수 있어야 함
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
  await dialog.getByRole('button', { name: '취소' }).click()
  await expect(dialog).toHaveCount(0)

  await page.getByRole('button', { name: '비밀번호 입력' }).click()
  await expect(field).toBeFocused()
  await page.keyboard.type('1234')
  await page.keyboard.press('Enter')
  await expect(dialog).toHaveCount(0)
  await expectPage(page, 1, 1)
  const { files } = await readLibrary(page)
  expect(files).toMatchObject([{ name: '잠근 도면.pdf', thumbnail: null }])
  expect(JSON.stringify(files)).not.toContain('"1234"')

  await page.reload()
  await expect(dialog).toBeVisible()
})

test('손상된 PDF와 이름만 PDF인 파일은 열 수 없는 이유를 알린다', async ({ page }) => {
  await openPdf(page, '받다가 끊긴 도면.pdf', Buffer.from('%PDF-1.7\n내용이 끊김'))
  await expect(page.getByRole('alert')).toContainText('원본을 다시 받아서 추가해 주세요.')
  await expect(page.getByRole('button', { name: /받다가 끊긴 도면\.pdf 손상된 파일이에요/ })).toBeVisible()

  await openFiles(page, { name: '이름만.pdf', content: '도면이 아닌 내용' })
  await expect(page.getByRole('dialog', { name: '파일을 열 수 없어요' })).toContainText(
    'DWG, DXF, PDF 형식의 내용이 아니에요.',
  )
})

test('깨진 쪽은 볼 수 없다고 알리고, 앞쪽은 그대로 보고 찾을 수 있다', async ({ page }) => {
  const broken = THREE_PAGES.toString('latin1').replace('[6 0 R 8 0 R 10 0 R]', '[6 0 R 0 0 R 10 0 R]')
  await openPdf(page, '깨진 쪽.pdf', Buffer.from(broken, 'latin1'))
  await waitForPage(page)
  await page.keyboard.press('PageDown')
  await expect(page.getByText('이 쪽을 볼 수 없어요')).toBeVisible()
  await page.keyboard.press('PageUp')
  // PDF.js는 깨진 쪽에서 쪽 세기를 멈춤
  await expectPage(page, 1, 2)
  await expectFittedPage(page, A4.width / A4.height)
  await page.keyboard.press('Control+f')
  await page.keyboard.type('사무실')
  await expect(page.getByText('검색 결과 1개')).toBeVisible()
})

test('한 번 연 뒤에는 인터넷이 없어도 PDF가 열리고 한글을 찾는다', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  await context.setOffline(true)
  await openPdf(page, '평면도.pdf', THREE_PAGES)
  await waitForPage(page)
  await page.keyboard.press('Control+f')
  await page.keyboard.type('화장실')
  await expect(page.getByText('검색 결과 1개')).toBeVisible()
})

test.describe('PDF를 여는 묶음을 받지 못한 화면', () => {
  test.use({ serviceWorkers: 'block' })

  for (const part of ['PdfViewer-*.js', 'pdf.worker*.mjs']) {
    test(`${part}: 연결을 확인하라고 알리고, 다시 열면 PDF가 나온다`, async ({ page }) => {
      await page.route(`**/assets/${part}`, (route) => route.abort())
      await openPdf(page, '평면도.pdf', THREE_PAGES)
      await expect(page.getByRole('alert')).toContainText('인터넷 연결을 확인하고 다시 열어 주세요.')

      await page.unroute(`**/assets/${part}`)
      await page.getByRole('button', { name: '다시 열기' }).click()
      await expectPage(page, 1, 3)
    })
  }
})
