import { expect, type Locator, type Page } from '@playwright/test'

const MAX_TABS = 80

const isFocused = (target: Locator) => target.evaluate((element) => element === document.activeElement)

// 키보드로 옮겨 간 포커스가 테두리나 그림자로 보이는지
const hasFocusMark = (target: Locator) =>
  target.evaluate((element) => {
    const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(element)
    return (outlineStyle !== 'none' && Number.parseFloat(outlineWidth) > 0) || boxShadow !== 'none'
  })

// Tab만 눌러 그 요소까지 감
export async function tabTo(page: Page, target: Locator, left = MAX_TABS): Promise<void> {
  if (await isFocused(target)) {
    expect(await hasFocusMark(target), await target.evaluate((element) => element.outerHTML.slice(0, 300))).toBe(true)
    return
  }
  expect(left).toBeGreaterThan(0)
  await page.keyboard.press('Tab')
  return tabTo(page, target, left - 1)
}

// 열리는 움직임이 끝날 때까지. 그 전에 누른 글쇠는 듣지 않을 때가 있음.
// 화면을 두 번 더 기다리는 것은, 안의 내용이 바뀌면 겹쳐 뜨는 부품이 다음 화면에서 포커스를 창으로 한 번 더 되돌리기 때문
export async function waitOpened(overlay: Locator) {
  await expect(overlay).toBeVisible()
  await expect(overlay).not.toHaveAttribute('data-starting-style')
  await overlay.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

export async function closeWithEscape(page: Page, overlay: Locator) {
  await waitOpened(overlay)
  await page.keyboard.press('Escape')
  await expect(overlay).toHaveCount(0)
}
