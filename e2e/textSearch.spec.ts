import { expect, test, type Page } from '@playwright/test'
import { getBox, openFixture, readInkRange } from './screen.ts'

const getField = (page: Page) => page.getByRole('searchbox', { name: '도면 안의 문자 검색' })
const getRows = (page: Page) => page.getByRole('search').getByRole('listitem')

type Options = {
  // 서랍이나 버튼이 도면을 가린 오른쪽과 아래쪽의 길이(px)
  covered?: { right: number; bottom: number }
  // 한가운데에서 어긋나도 되는 길이(px). 블록과 표 안의 문자는 엔진이 어림한 자리라 조금 어긋남
  tolerance?: number
}

// 휴대폰에서 도면 위에 떠 있는 전체 보기 버튼의 자리
const FIT_BUTTON = { right: 0, bottom: 60 }

// 시험 도면의 문자는 서로 멀리 떨어져 있어, 찾은 문자로 옮긴 화면에는 그 문자만 보임
async function expectOnlyTextInCenter(page: Page, { covered = { right: 0, bottom: 0 }, tolerance = 12 }: Options = {}) {
  const canvas = await getBox(page, 'canvas')
  await expect
    .poll(async () => {
      const { left, top, right, bottom } = await readInkRange(page, covered)
      const width = canvas.width - covered.right
      const height = canvas.height - covered.bottom
      return {
        isInCenter: Math.abs((left + right) / 2 - 0.5) * width < tolerance,
        isLegible: (bottom - top) * height > 10 && (bottom - top) * height < 20,
        isAlone: (right - left) * width < 140,
      }
    })
    .toEqual({ isInCenter: true, isLegible: true, isAlone: true })
}

test('띄어 쓴 문자까지 찾고, Enter를 누를 때마다 다음 문자가 화면 한가운데로 온다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await page.keyboard.press('Control+f')
  await expect(getField(page)).toBeFocused()
  await page.keyboard.type('사무실')
  await expect(page.getByText('검색 결과 7개')).toBeVisible()
  await expect(getRows(page).first().locator('mark')).toHaveText('사 무 실')
  await expect(getRows(page).locator('button > span:nth-child(2)')).toHaveText([
    '문자',
    '문자',
    '문자',
    '블록',
    '블록',
    '표',
    '문자',
  ])

  const visitNext = async (order: number, tolerance?: number) => {
    await page.getByRole('button', { name: '전체 보기' }).click()
    await getField(page).press('Enter')
    await expect(page.getByText(`검색 결과 7개 중 ${order}번째`)).toBeVisible()
    await expect(
      getRows(page)
        .nth(order - 1)
        .getByRole('button'),
    ).toHaveAttribute('aria-current', 'true')
    await expectOnlyTextInCenter(page, { tolerance })
  }
  await visitNext(1)
  await visitNext(2)
  await visitNext(3)
  await visitNext(4, 40)
  await visitNext(5, 40)
  await visitNext(6, 40)
})

test('다른 배치의 결과로 옮겨 가면 배치가 바뀌고, 결과의 순서는 그대로다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await page.keyboard.press('Control+f')
  await page.keyboard.type('사무실')
  await expect(getRows(page).first()).toContainText('모형')
  await expect(getRows(page).last()).toContainText('Layout1')

  await getRows(page).last().getByRole('button').click()
  await expect(page.getByRole('button', { name: 'Layout1', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('배치를 바꾸는 중이에요')).toHaveCount(0)
  await expect(page.getByText('검색 결과 7개 중 7번째')).toBeVisible()

  await getField(page).press('Enter')
  await expect(page.getByRole('button', { name: '모형', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expectOnlyTextInCenter(page)
})

test('글자를 적은 방식이 달라도 찾고, 찾은 글자를 도면에 적힌 대로 보여 준다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await page.keyboard.press('Control+f')

  await getField(page).fill('전용 면적')
  await expect(getRows(page).locator('mark')).toHaveText('전용면적')
  await getField(page).fill('m2')
  await expect(getRows(page).locator('mark')).toHaveText('㎡')
  await getField(page).fill('a-101')
  await expect(getRows(page).locator('mark')).toHaveText('Ａ－101')
  await getField(page).fill('없는 문자')
  await expect(page.getByText('검색 결과가 없어요')).toBeVisible()
})

test('꺼진 레이어의 문자는 레이어를 켜야 찾는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await page.keyboard.press('Control+f')
  await page.keyboard.type('배관')
  await expect(page.getByText('검색 결과가 없어요')).toBeVisible()

  await page.getByRole('tab', { name: '레이어' }).click()
  await page.getByRole('checkbox', { name: '설비' }).check()
  await page.getByRole('tab', { name: '검색' }).click()
  await expect(getField(page)).toHaveValue('배관')
  await expect(getRows(page)).toHaveCount(1)
})

test('측정 중에는 다른 배치의 결과로 옮겨 가지 않는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await page.getByRole('button', { name: '측정' }).click()
  // 엔진이 첫 점을 받기 시작하면서 초점을 가져간 뒤
  await expect(page.locator('.ml-floating-input input').first()).toBeFocused()
  await page.keyboard.press('Control+f')
  await page.keyboard.type('확대도')
  await expect(getRows(page).getByRole('button')).toBeDisabled()
  await page.keyboard.press('Enter')
  await expect(page.getByText('검색 결과 1개')).toBeVisible()
  await expect(page.getByRole('button', { name: '모형', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test.describe('패널을 늘 보일 자리가 없는 PC', () => {
  test.use({ viewport: { width: 1100, height: 800 } })

  test('서랍을 바꿔 열어도 바로 입력할 수 있고, 찾은 문자가 서랍에 가리지 않는다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    await page.keyboard.press('l')
    await expect(page.getByRole('searchbox', { name: '레이어 이름 검색' })).toBeFocused()
    await page.keyboard.press('Control+f')
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await expect(getField(page)).toBeFocused()

    await page.keyboard.type('사무실')
    await page.keyboard.press('Enter')
    await expect(page.getByText('검색 결과 7개 중 1번째')).toBeVisible()
    const drawer = page.getByRole('dialog', { name: '문자 검색' })
    await expect(drawer).not.toHaveAttribute('data-starting-style')
    const canvas = await getBox(page, 'canvas')
    const drawerWidth = await drawer.evaluate((element) => element.getBoundingClientRect().width)
    await expectOnlyTextInCenter(page, { covered: { right: drawerWidth, bottom: 0 } })

    await page.mouse.click(canvas.x + 50, canvas.y + 50)
    // 닫히는 동안에도 잠깐은 보이므로 열린 상태인지를 봄
    await expect(drawer).toHaveAttribute('data-open')
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
  })

  test('다시 열면 먼저 찾던 글자가 골라져 있어 새 글자로 바로 바꿔 쓴다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    await page.keyboard.press('Control+f')
    await page.keyboard.type('사무실')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.keyboard.press('Control+f')
    await expect(getField(page)).toBeFocused()
    await page.keyboard.type('전용')
    await expect(getField(page)).toHaveValue('전용')
  })
})

test.describe('휴대폰', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('결과를 누르면 시트가 닫히며 옮겨 가고, 다시 열면 찾던 결과가 그대로 보인다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    // 초점이 잠깐만 스쳐도 화면 키보드가 올라왔다 내려감
    await page.evaluate(() => {
      document.addEventListener('focusin', ({ target }) => {
        if (target instanceof HTMLInputElement) document.body.dataset.focused = 'input'
      })
    })
    await page.getByRole('button', { name: '검색' }).tap()
    await expect(page.getByRole('dialog', { name: '문자 검색' })).toBeFocused()
    await expect(page.locator('body')).not.toHaveAttribute('data-focused')
    await getField(page).fill('사무실')
    await page.keyboard.press('Enter')
    await expect(getField(page)).not.toBeFocused()

    await getRows(page).nth(1).getByRole('button').tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expectOnlyTextInCenter(page, { covered: FIT_BUTTON })

    await page.getByRole('button', { name: '검색' }).tap()
    await expect(getField(page)).toHaveValue('사무실')
    await expect(page.getByText('검색 결과 7개 중 2번째')).toBeVisible()
  })

  test('화면보다 긴 문자는 다 보이는 크기로 줄인다', async ({ page }) => {
    await openFixture(page, 'texts.dxf')
    await page.getByRole('button', { name: '검색' }).tap()
    await getField(page).fill('콘크리트')
    await getRows(page).getByRole('button').tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect
      .poll(async () => {
        const { left, right } = await readInkRange(page, FIT_BUTTON)
        return right - left
      })
      .toBeGreaterThan(0.8)
    const { left, right } = await readInkRange(page, FIT_BUTTON)
    expect(left).toBeGreaterThan(0.005)
    expect(right).toBeLessThan(0.995)
  })
})
