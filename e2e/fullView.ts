import { expect, type Page } from '@playwright/test'
import { getBox } from './screen.ts'

export const getOpenButton = (page: Page) => page.getByRole('button', { name: '도면만 보기', exact: true })
export const getCloseButton = (page: Page) => page.getByRole('button', { name: '도면만 보기 끝내기' })
export const getTurnButton = (page: Page) => page.getByRole('button', { name: '화면 회전' })

export async function openFullView(page: Page) {
  await getOpenButton(page).click()
  await expect(getCloseButton(page)).toBeFocused()
}

// 창 크기가 바뀌면 엔진이 한 박자 뒤에 새 크기를 따라옴
export async function expectFilled(page: Page) {
  await expect.poll(() => getBox(page, 'canvas')).toMatchObject({ x: 0, y: 0, ...page.viewportSize() })
}
