import { expect, test } from '@playwright/test'
import { addFolder, enterFolder, getFolderRow, openFiles, openRowMenu } from './library.ts'
import { getBox } from './screen.ts'

// 화면 키보드가 올라온 휴대폰에서 보이는 높이. 아이폰과 안드로이드에서 잰 값 가운데 작은 쪽
const HEIGHT_ABOVE_KEYBOARD = 404

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
})

test('마지막으로 본 탭을 기억한다', async ({ page }) => {
  await page.getByRole('tab', { name: '최근' }).click()
  await expect(page.getByText('최근에 연 도면이 없어요')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('tab', { name: '최근' })).toHaveAttribute('aria-selected', 'true')
})

test('폴더 이름은 비울 수 없고 같은 위치에 겹칠 수 없다', async ({ page }) => {
  await addFolder(page, '전기')
  await page.getByRole('button', { name: '새 폴더', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '새 폴더' })
  await dialog.getByRole('button', { name: '만들기' }).click()
  await expect(dialog).toContainText('폴더 이름을 입력해 주세요.')

  await dialog.getByRole('textbox').fill(' 전기 ')
  await dialog.getByRole('button', { name: '만들기' }).click()
  await expect(dialog).toContainText('같은 위치에 같은 이름의 폴더가 있어요.')
  await dialog.getByRole('button', { name: '취소' }).click()

  await openRowMenu(page, '전기 폴더', '이름 바꾸기')
  await page.getByRole('textbox', { name: '폴더 이름' }).fill('기계')
  await page.getByRole('button', { name: '저장' }).click()
  await expect(getFolderRow(page, '기계')).toBeVisible()
  await expect(getFolderRow(page, '전기')).toHaveCount(0)
})

test('폴더 안에서 연 도면은 그 폴더에 들어가고, 같은 파일을 밖에서 다시 열면 있던 도면이 열린다', async ({ page }) => {
  await addFolder(page, '마산')
  await enterFolder(page, '마산')
  await addFolder(page, '전기')
  await enterFolder(page, '전기')
  await expect(page.getByText('도면 › 마산')).toBeVisible()
  await openFiles(page, 'basic.dxf')
  await expect(page).toHaveURL(/\/viewer\/.+\?folder=.+/)
  await expect(page.getByRole('link', { name: /basic\.dxf/ })).toBeVisible()

  await page.goto('/')
  await expect(getFolderRow(page, '마산')).toContainText('폴더 1개, 도면 1개')
  await openFiles(page, 'basic.dxf')
  await expect(page.getByText('이미 목록에 있는 도면이에요')).toBeVisible()
  await expect(page.getByText('위치: 도면 › 마산 › 전기')).toBeVisible()
  await expect(page).toHaveURL(/\/viewer\/[0-9a-f]{64}$/)

  await page.getByRole('tab', { name: '최근' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'basic.dxf' })).toHaveCount(1)
  await expect(page.getByRole('link', { name: /basic\.dxf/ })).toContainText('마산 › 전기')
})

test('도면과 폴더를 옮길 때 지금 위치는 고를 수 없고, 폴더를 만들면서 옮길 수 있다', async ({ page }) => {
  await openFiles(page, 'basic.dxf')
  await addFolder(page, '마산')

  await openRowMenu(page, 'basic.dxf', '폴더로 이동')
  const moving = page.getByRole('dialog', { name: '이동할 위치' })
  await expect(moving.getByText('지금 위치')).toBeVisible()
  await expect(moving.getByRole('button', { name: /맨 위/ })).toHaveCount(0)
  await moving.getByRole('button', { name: '마산' }).click()
  await expect(page.getByText('도면을 옮겼어요')).toBeVisible()
  await expect(getFolderRow(page, '마산')).toContainText('도면 1개')

  await enterFolder(page, '마산')
  await openRowMenu(page, 'basic.dxf', '폴더로 이동')
  await moving.getByRole('button', { name: '새 폴더에 넣기' }).click()
  await page.getByRole('textbox', { name: '폴더 이름' }).fill('제출본')
  await page.getByRole('button', { name: '만들기' }).click()
  await expect(page.getByText('새 폴더를 만들고 도면을 옮겼어요')).toBeVisible()
  await page.getByRole('button', { name: '상위 폴더' }).click()
  await expect(getFolderRow(page, '제출본')).toContainText('도면 1개')

  // 자기 자신과 그 아래로는 옮길 수 없음
  await enterFolder(page, '마산')
  await addFolder(page, '전기')
  await page.getByRole('button', { name: '상위 폴더' }).click()
  await openRowMenu(page, '마산 폴더', '이동')
  await expect(moving.getByRole('button')).toHaveText(['제출본'])
  await moving.getByRole('button', { name: '제출본' }).click()
  await expect(page.getByText('폴더를 옮겼어요')).toBeVisible()
  await expect(getFolderRow(page, '제출본')).toContainText('폴더 2개, 도면 1개')
})

test('폴더를 지우기 전에 이름과 안의 폴더 수, 도면 수를 보여 준다', async ({ page }) => {
  await addFolder(page, '마산')
  await enterFolder(page, '마산')
  await addFolder(page, '전기')
  await openFiles(page, 'basic.dxf', 'numbers.dxf')
  await page.getByRole('button', { name: '상위 폴더' }).click()

  await openRowMenu(page, '마산 폴더', '삭제')
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toContainText('마산')
  await expect(dialog).toContainText('안에 든 폴더 1개, 도면 2개도 함께 지워요. 원본 파일은 그대로예요.')
  await dialog.getByRole('button', { name: '삭제' }).click()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
})

test('키보드로 폴더를 드나들면 포커스가 상위 폴더 버튼과 폴더 탭으로 간다', async ({ page }) => {
  await addFolder(page, '마산')
  await getFolderRow(page, '마산').press('Enter')
  await expect(page.getByRole('button', { name: '상위 폴더' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('tab', { name: '폴더' })).toBeFocused()
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('뒤로 가면 뷰어에서 같은 폴더로, 다시 폴더 한 단계 위로 간다', async ({ page }) => {
    await addFolder(page, '마산')
    await enterFolder(page, '마산')
    await openFiles(page, 'basic.dxf')
    await expect(page).toHaveURL(/viewer/)
    await expect(page.getByRole('tab', { name: '폴더' })).toBeHidden()

    await page.goBack()
    await expect(page.getByRole('button', { name: '상위 폴더' })).toBeVisible()
    await expect(page.getByRole('link', { name: /basic\.dxf/ })).toBeVisible()

    await page.goBack()
    await expect(page.getByRole('button', { name: '상위 폴더' })).toHaveCount(0)
    await expect(getFolderRow(page, '마산')).toBeVisible()
  })

  test('새 폴더 창은 오류 문구가 나와도 버튼까지 화면 키보드 위에 보인다', async ({ page }) => {
    await page.getByRole('button', { name: '새 폴더', exact: true }).tap()
    const dialog = page.getByRole('dialog', { name: '새 폴더' })
    await dialog.getByRole('button', { name: '만들기' }).tap()
    await expect(dialog).toContainText('폴더 이름을 입력해 주세요.')
    expect((await getBox(page, '[data-slot="dialog-content"]')).bottom).toBeLessThan(HEIGHT_ABOVE_KEYBOARD)
  })
})
