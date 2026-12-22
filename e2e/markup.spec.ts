import { expect, test } from '@playwright/test'
import {
  countMarkupInk,
  drawMarkup,
  getMarkupButton,
  getMarkupMenu,
  getSpot,
  readMarkupCount,
  readStored,
  startMarkup,
  startTyping,
  writeText,
} from './markup.ts'
import { getGuide, getMeasured, startMeasuring } from './measure.ts'
import { openFiles, openRowMenu } from './library.ts'
import { openFixture, selectBackground, switchLayout, waitForDrawing, waitForNextDrawing } from './screen.ts'

test('여섯 가지를 그리고, 표시를 끄고 켜고, 확인 창을 거쳐 모두 지운다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const at = await getSpot(page)

  await startMarkup(page, '구름')
  await expect(getGuide(page, '구름으로 감쌀 곳의 한쪽 구석을 누르세요.')).toBeVisible()
  await expect(page.getByText('마크업: 구름').locator('visible=true')).toBeVisible()
  await page.mouse.click(at(0.1, 0.1).x, at(0.1, 0.1).y)
  await expect(getGuide(page, '반대쪽 구석을 누르세요.')).toBeVisible()
  await page.mouse.click(at(0.25, 0.3).x, at(0.25, 0.3).y)
  await drawMarkup(page, '화살표', at(0.3, 0.1), at(0.4, 0.3))
  await drawMarkup(page, '사각형', at(0.45, 0.1), at(0.6, 0.3))
  await drawMarkup(page, '원', at(0.75, 0.2), at(0.8, 0.2))
  await drawMarkup(page, '형광펜', at(0.1, 0.6), at(0.3, 0.7))
  await writeText(page, at(0.6, 0.7), '현장 확인')

  await expect(page.getByText('현장 확인', { exact: true })).toBeVisible()
  expect(await readMarkupCount(page)).toBe(6)
  expect(await countMarkupInk(page)).toBeGreaterThan(200)

  await getMarkupButton(page).click()
  await getMarkupMenu(page).getByRole('checkbox', { name: '마크업 표시' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByText('현장 확인', { exact: true })).toBeHidden()
  expect(await countMarkupInk(page)).toBe(0)

  // 새로 그리기를 시작할 때 다시 켜지는 표시
  await startMarkup(page, '사각형')
  await expect(page.getByText('현장 확인', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')

  const confirm = page.getByRole('alertdialog', { name: '마크업을 모두 지울까요?' })
  await getMarkupButton(page).click()
  await getMarkupMenu(page).getByRole('button', { name: '모두 지우기' }).click()
  await confirm.getByRole('button', { name: '취소' }).click()
  await expect(confirm).toHaveCount(0)
  expect(await readMarkupCount(page)).toBe(6)

  await getMarkupButton(page).click()
  await getMarkupMenu(page).getByRole('button', { name: '모두 지우기' }).click()
  await confirm.getByRole('button', { name: '모두 지우기' }).click()
  await expect(page.getByText('현장 확인', { exact: true })).toHaveCount(0)
  expect(await readMarkupCount(page)).toBe(0)
  await getMarkupButton(page).click()
  await expect(getMarkupMenu(page).getByRole('button', { name: '모두 지우기' })).toBeDisabled()
})

test('PC에서 문자는 누른 자리에 바로 쓰고, 비우거나 취소하면 남지 않는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  const at = await getSpot(page)
  const zoom = page.getByTitle('전체 보기를 100%로 본 배율')
  await page.mouse.move(at(0.5, 0.5).x, at(0.5, 0.5).y)
  await page.mouse.wheel(0, -300)
  await expect(zoom).not.toHaveText('100%')
  const zoomed = await zoom.innerText()

  // 쓰는 중의 F는 전체 보기가 아니라 글자
  await startTyping(page, at(0.2, 0.2))
  await expect(getGuide(page, '문자를 입력하세요.')).toBeVisible()
  await page.keyboard.type('F동 확인')
  await expect(page.getByTitle('전체 보기를 100%로 본 배율')).toHaveText(zoomed)
  await page.getByRole('button', { name: /^완료/ }).click()
  await expect(page.getByText('F동 확인', { exact: true })).toBeVisible()

  await startTyping(page, at(0.5, 0.5))
  await page.keyboard.type('지울 글')
  await page.getByRole('button', { name: /^취소/ }).click()
  await expect(getMarkupButton(page)).toBeEnabled()

  await startTyping(page, at(0.7, 0.5))
  await page.keyboard.press('Enter')
  await expect(getMarkupButton(page)).toBeEnabled()

  await expect(page.getByText('지울 글')).toHaveCount(0)
  await expect(page.getByText('Note')).toHaveCount(0)
  expect(await readMarkupCount(page)).toBe(1)
})

test('마크업과 측정은 다시 열어도 남고, 원본 파일은 그대로이며, 열기만 해서는 고친 시각이 바뀌지 않는다', async ({
  page,
}) => {
  await openFixture(page, 'texts.dxf')
  expect((await readStored(page)).annotation).toBeUndefined()
  const at = await getSpot(page)
  await writeText(page, at(0.3, 0.4), '다시 열어도')
  await startMeasuring(page, '거리')
  await page.mouse.click(at(0.1, 0.9).x, at(0.1, 0.9).y)
  await page.mouse.click(at(0.5, 0.9).x, at(0.5, 0.9).y)
  await expect(getMeasured(page)).toContainText('거리')
  const measured = (await getMeasured(page).textContent()) ?? ''
  const saved = await readStored(page)
  expect(saved.annotation?.markups).toHaveLength(1)

  await page.reload()
  await waitForDrawing(page)
  await expect(page.getByText('다시 열어도', { exact: true })).toBeVisible()
  await expect(getMeasured(page)).toHaveText(measured)
  const reopened = await readStored(page)
  expect(reopened.contentHash).toBe(reopened.hash)
  expect(reopened.annotation?.updatedAt).toBe(saved.annotation?.updatedAt)
})

test('다른 도면을 보는 중에 지운 도면을 다시 넣으면 지운 마크업이 나오지 않는다', async ({ page }) => {
  await openFixture(page, 'basic.dxf')
  const at = await getSpot(page)
  await drawMarkup(page, '사각형', at(0.2, 0.2), at(0.4, 0.4))
  await expect.poll(async () => (await readStored(page)).annotation?.markups).toHaveLength(1)
  await openFiles(page, 'texts.dxf')
  await waitForNextDrawing(page, 'texts.dxf')

  await openRowMenu(page, 'basic.dxf', '목록에서 삭제')
  await page.getByRole('button', { name: '삭제', exact: true }).click()
  await expect(page.getByText('도면을 목록에서 삭제했어요')).toBeVisible()
  await openFiles(page, 'basic.dxf')
  await waitForNextDrawing(page, 'basic.dxf')
  expect(await readMarkupCount(page)).toBe(0)
  expect(await countMarkupInk(page)).toBe(0)
})

test('마크업은 그린 배치에서만 보이고, 배경을 바꿔 다시 그려도 다른 배치에 나타나지 않는다', async ({ page }) => {
  await openFixture(page, 'texts.dxf')
  await switchLayout(page, 'Layout1')
  const at = await getSpot(page)
  await drawMarkup(page, '구름', at(0.2, 0.2), at(0.5, 0.5))
  await writeText(page, at(0.6, 0.6), '배치 메모')

  await switchLayout(page, '모형')
  await expect(page.getByText('배치 메모', { exact: true })).toBeHidden()
  expect(await countMarkupInk(page)).toBe(0)
  await selectBackground(page, '흰색')
  await expect(page.getByText('배치 메모', { exact: true })).toBeHidden()
  expect(await countMarkupInk(page)).toBe(0)

  await switchLayout(page, 'Layout1')
  await expect(page.getByText('배치 메모', { exact: true })).toBeVisible()
  expect(await countMarkupInk(page)).toBeGreaterThan(100)
})
