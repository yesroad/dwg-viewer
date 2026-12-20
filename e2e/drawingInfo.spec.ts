import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { openFiles } from './library.ts'
import { openFixture, waitForNextDrawing } from './screen.ts'

const readBasic = () => readFile('src/test/fixtures/basic.dxf', 'utf8')

const getValue = (page: Page, term: string) => page.locator('dt', { hasText: term }).locator('+ dd')

test('형식, 크기, 단위와 원본과 다르게 보이는 것을 모두 알린다', async ({ page }) => {
  await openFixture(page, 'info.dxf')
  await page.getByRole('tab', { name: '정보' }).click()

  await expect(page.getByText('2007 형식', { exact: true })).toBeVisible()
  await expect(page.getByText('AutoCAD 2007 ~ 2009의 형식 (AC1021)')).toBeVisible()
  await expect(getValue(page, '파일 크기')).toHaveText('8 KB')
  await expect(getValue(page, '도면에 적힌 단위')).toHaveText('mm')
  await expect(getValue(page, '없는 Xref')).toHaveText('X-GRID.dwg, X-기둥.dwg')
  await expect(getValue(page, '표시 못 한 객체')).toHaveText(
    '3D 솔리드 1, OLE 1, PDF 언더레이 2, 프록시 객체 1, 그 밖의 객체 1, 이미지 1',
  )
  await expect(getValue(page, '대체된 폰트')).toHaveText('txt, gulim, romans, ghs.shx')
})

test('다르게 보이는 것이 없으면 없다고 알린다', async ({ page }) => {
  const content = (await readBasic())
    .replace('\ntxt\n', '\nNotoSansKR.ttf\n')
    .replace('\ngulim.ttc\n', '\nNotoSansKR.ttf\n')
  await page.goto('/')
  await openFiles(page, { name: '같은 폰트.dxf', content })
  await waitForNextDrawing(page, '같은 폰트.dxf')
  await page.getByRole('tab', { name: '정보' }).click()
  await expect(page.getByText('다르게 보이는 것을 찾지 못했어요.')).toBeVisible()
  await expect(page.locator('dt')).toHaveText(['파일 크기', '도면에 적힌 단위'])
})

test('단위가 적혀 있지 않은 도면에 앞 도면의 단위가 남지 않는다', async ({ page }) => {
  const basic = await readBasic()
  const unit = /\$INSUNITS\n70\n4\n/
  expect(basic).toMatch(unit)

  await page.goto('/')
  await openFiles(page, { name: '인치.dxf', content: basic.replace(unit, '$INSUNITS\n70\n1\n') })
  await waitForNextDrawing(page, '인치.dxf')
  await page.getByRole('tab', { name: '정보' }).click()
  await expect(getValue(page, '도면에 적힌 단위')).toHaveText('inch')

  await openFiles(page, { name: '단위 없음.dxf', content: basic.replace(/9\n\$INSUNITS\n70\n4\n/, '') })
  await waitForNextDrawing(page, '단위 없음.dxf')
  await page.getByRole('tab', { name: '정보' }).click()
  await expect(getValue(page, '도면에 적힌 단위')).toHaveText('없음')
})

test.describe('패널을 늘 보일 자리가 없는 PC', () => {
  test.use({ viewport: { width: 1100, height: 800 } })

  test('도구 막대의 버튼으로 서랍에서 본다', async ({ page }) => {
    await openFixture(page, 'info.dxf')
    await page.getByRole('button', { name: '도면 정보' }).click()
    await expect(page.getByRole('dialog', { name: '도면 정보' }).getByText('2007 형식', { exact: true })).toBeVisible()
  })
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('더 보기에서 시트로 열고, 닫으면 더 보기 버튼으로 돌아온다', async ({ page }) => {
    await openFixture(page, 'info.dxf')
    const moreButton = page.getByRole('button', { name: '더 보기' })
    await moreButton.tap()
    await page.getByRole('menuitem', { name: '도면 정보' }).tap()

    const sheet = page.getByRole('dialog', { name: '도면 정보' })
    await expect(sheet.getByText('X-GRID.dwg')).toBeVisible()
    await sheet.getByRole('button', { name: '닫기' }).tap()
    await expect(sheet).toHaveCount(0)
    await expect(moreButton).toBeFocused()
  })
})
