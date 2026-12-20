import type { Page } from '@playwright/test'

export const getSettings = (page: Page) => page.getByRole('region', { name: '설정' })
export const getSettingsLink = (page: Page) => page.getByRole('link', { name: '설정', exact: true })
export const getUnit = (page: Page, name: string) =>
  getSettings(page).getByRole('group', { name: '측정 단위' }).getByRole('button', { name, exact: true })

export async function openSettings(page: Page) {
  await getSettingsLink(page).click()
  await getSettings(page).getByRole('heading', { name: '설정' }).waitFor()
}

export async function goBack(page: Page) {
  await getSettings(page).getByRole('button', { name: '뒤로' }).click()
}
