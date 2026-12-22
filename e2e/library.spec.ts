import { expect, test } from '@playwright/test'
import {
  addFolder,
  changeStoredDrawing,
  enterFolder,
  openFiles,
  OPENABLE_FORMATS_TEXT,
  openRowMenu,
} from './library.ts'

const EXTENSIONS = `.${OPENABLE_FORMATS_TEXT.toLowerCase().replaceAll(', ', ',.')}`

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
})

test('파일 하나를 열면 그 도면으로 이동하고, 앱을 다시 켜도 목록에 남아 있다', async ({ page, context }) => {
  await openFiles(page, 'basic.dxf')
  await expect(page).toHaveURL(/\/viewer\/[0-9a-f]{64}$/)
  await expect(page.getByRole('link', { name: /basic\.dxf/ })).toHaveAttribute('aria-current', 'page')
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto('/')
  await expect(reopened.getByRole('link', { name: /basic\.dxf/ })).toContainText(/KB, \d{4}-\d{2}-\d{2}/)
  await expect(reopened.getByText(/이 기기에 도면 1개\(.+KB\)를 저장했어요/)).toBeVisible()
})

test('파일 선택 창에는 도면 확장자만 넣고 여러 개를 고를 수 있다', async ({ page }) => {
  const input = page.locator('input[type="file"]')
  await expect(input).toHaveAttribute('accept', EXTENSIONS)
  await expect(input).toHaveAttribute('multiple')
})

test('여러 개를 고르면 목록에 넣고, 도면이 아닌 파일은 빼고 알린다', async ({ page }) => {
  await openFiles(page, 'basic.dxf', 'numbers.dxf', '../setup.ts')
  await expect(page.getByText('도면 2개를 추가했어요')).toBeVisible()
  await expect(page.getByText(`1개는 ${OPENABLE_FORMATS_TEXT} 파일이 아니라서 뺐어요.`)).toBeVisible()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', { name: /basic\.dxf/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /numbers\.dxf/ })).toBeVisible()
})

test('도면이 아닌 확장자는 알림으로 막고 목록에 넣지 않는다', async ({ page }) => {
  await openFiles(page, { name: '견적서.hwp', content: '도면이 아닌 내용' })
  await expect(page.getByText(`${OPENABLE_FORMATS_TEXT} 파일만 열 수 있어요.`)).toBeVisible()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
})

test('확장자만 도면인 파일은 실패 행으로 남고, 이유를 보고 지울 수 있다', async ({ page }) => {
  await openFiles(page, { name: '사진.dwg', content: '사진 파일의 내용' })
  const dialog = page.getByRole('dialog', { name: '파일을 열 수 없어요' })
  await expect(dialog).toContainText('형식의 내용이 아니에요.')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: /사진\.dwg.*형식이 아니에요/ }).click()
  await dialog.getByRole('button', { name: '목록에서 삭제' }).click()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
})

test('열지 못한 행에서 원본을 다시 고르면 실패한 행이 바뀐다', async ({ page }) => {
  await addFolder(page, '전기')
  await enterFolder(page, '전기')
  await openFiles(page, { name: 'basic.dxf', content: '받다가 끊긴 파일' })

  const choosing = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: '다시 추가' }).click()
  await (await choosing).setFiles('src/test/fixtures/basic.dxf')
  await expect(page).toHaveURL(/\/viewer\/[0-9a-f]{64}\?folder=/)
  await expect(page.getByRole('link', { name: /basic\.dxf/ })).toBeVisible()
  await expect(page.getByText('형식이 아니에요')).toHaveCount(0)
})

test('뷰어가 남긴 썸네일과 손상 표시가 행에 보인다', async ({ page }) => {
  await openFiles(page, 'basic.dxf', 'numbers.dxf')
  await expect(page.getByRole('link', { name: /numbers\.dxf/ })).toBeVisible()
  await changeStoredDrawing(page, 'numbers.dxf', { openFailure: 'damaged' })
  await expect(page.getByRole('button', { name: /numbers\.dxf 손상된 파일이에요/ })).toBeVisible()

  await changeStoredDrawing(page, 'basic.dxf', { thumbnail: 'image' })
  const thumbnail = page.getByRole('link', { name: /basic\.dxf/ }).locator('img')
  await expect.poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(30)
})

test('PC에서는 창에 끌어다 놓아 열 수 있다', async ({ page }) => {
  const files = await page.evaluateHandle(() => {
    const transfer = new DataTransfer()
    transfer.items.add(
      new File(['0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1021\n0\nENDSEC\n0\nEOF\n'], '끌어온 도면.dxf'),
    )
    return transfer
  })
  await page.dispatchEvent('body', 'dragover', { dataTransfer: files })
  await expect(page.getByText('여기에 놓으면 도면을 열어요')).toBeVisible()
  await page.dispatchEvent('body', 'drop', { dataTransfer: files })
  await expect(page.getByText('여기에 놓으면 도면을 열어요')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /끌어온 도면\.dxf/ })).toBeVisible()
})

test('이름 검색은 전체 폴더에서 찾고 폴더를 먼저 보여 준다', async ({ page }) => {
  await addFolder(page, '평면 모음')
  await enterFolder(page, '평면 모음')
  // 맥에서 온 파일 이름은 자모가 풀려 있음
  await openFiles(page, {
    name: '1층 평면도.dxf'.normalize('NFD'),
    content: '0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF\n',
  })
  await expect(page.getByRole('link', { name: /1층 평면도\.dxf/ })).toBeVisible()
  await page.getByRole('button', { name: '상위 폴더' }).click()
  await openFiles(page, 'basic.dxf')

  await page.getByRole('searchbox', { name: '도면, 폴더 이름 검색' }).fill('평면')
  const rows = page.getByRole('tabpanel').getByRole('listitem')
  await expect(rows).toHaveCount(2)
  await expect(rows.nth(0)).toContainText('평면 모음')
  await expect(rows.nth(1)).toContainText('1층 평면도.dxf')
  await expect(rows.nth(1)).toContainText('평면 모음')

  await page.getByRole('searchbox').fill('없는 이름')
  await expect(page.getByText('검색 결과가 없어요')).toBeVisible()
})

test('목록에서 삭제하면 확인한 뒤 지우고, 보고 있던 도면이면 목록으로 돌아온다', async ({ page }) => {
  await openFiles(page, 'basic.dxf')
  await expect(page).toHaveURL(/viewer/)
  await openRowMenu(page, 'basic.dxf', '목록에서 삭제')
  await expect(page.getByRole('alertdialog')).toContainText('원본 파일은 그대로예요.')
  await page.getByRole('button', { name: '삭제', exact: true }).click()
  await expect(page.getByText('도면을 목록에서 삭제했어요')).toBeVisible()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
  await expect(page).toHaveURL('/')
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  // 확장자만 넣으면 아이폰이 사진 메뉴를 먼저 띄움
  test('파일 선택 창에 모르는 형식까지 넣어 파일 창이 바로 열리게 한다', async ({ page }) => {
    const input = page.locator('input[type="file"]')
    await expect(input).toHaveAttribute('accept', `${EXTENSIONS},application/octet-stream`)
  })
})
