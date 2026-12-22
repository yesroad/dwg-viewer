import { expect, test, type Route } from '@playwright/test'
import { chooseBackup, getImportButton, getImportDialog, readLibrary, saveBackup } from './backup.ts'
import { addFolder, enterFolder, getFolderRow, openFiles } from './library.ts'
import { drawMarks, drawMarkup, getSpot, readMarkupCount } from './markup.ts'
import { getMeasured } from './measure.ts'
import { openFixture, waitForDrawing } from './screen.ts'
import { getSettings, getUnit, goBack, openSettings } from './settings.ts'

test('백업을 빈 브라우저에서 가져오면 폴더, 도면, 마크업과 측정, 설정이 같고, 다시 가져오면 넣을 것이 없다', async ({
  page,
  browser,
}) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goto('/')
  await addFolder(page, '마산')
  await enterFolder(page, '마산')
  await openFiles(page, 'texts.dxf')
  await waitForDrawing(page)
  await drawMarks(page)
  await openSettings(page)
  await getUnit(page, 'm').click()
  await expect(getSettings(page)).toContainText('아직 백업하지 않았어요')

  const loaded = requests.length
  const backup = await saveBackup(page)
  expect(backup.name).toMatch(/^백업-\d{4}-\d{2}-\d{2}\.zip$/)
  await expect(page.getByText('백업 파일을 저장했어요')).toBeVisible()
  await expect(getSettings(page)).toContainText(`마지막 백업 ${backup.name.slice(3, 13)}`)
  // 백업 코드는 누른 뒤에 받음
  expect(requests.slice(loaded).some((url) => url.includes('exportBackup'))).toBe(true)
  expect(requests.slice(0, loaded).some((url) => /(?:ex|im)portBackup/.test(url))).toBe(false)
  const before = await readLibrary(page)
  expect(before.annotations[0]).toMatchObject({ markups: [{}], measurements: [{}] })

  const context = await browser.newContext({ baseURL: new URL(page.url()).origin })
  const other = await context.newPage()
  await other.goto('/settings')
  await chooseBackup(other, backup)
  await expect(getImportDialog(other)).toContainText('폴더 1개, 도면 1개가 들어 있어요.')
  await expect(getImportDialog(other)).toContainText('새로 추가: 폴더 1개, 도면 1개')
  await expect(getImportDialog(other)).toContainText(/필요한 공간: \d+ KB, 남은 공간: 약 [\d.]+ [GM]B/)
  await getImportButton(other).click()
  await expect(other.getByText('폴더 1개, 도면 1개 추가')).toBeVisible()
  await expect(getImportDialog(other)).toHaveCount(0)
  expect(await readLibrary(other)).toEqual(before)
  await expect(getUnit(other, 'm')).toHaveAttribute('aria-pressed', 'true')

  await chooseBackup(other, backup)
  await expect(getImportDialog(other)).toContainText('새로 넣을 것이 없어요.')
  await expect(getImportButton(other)).toBeDisabled()
  await getImportDialog(other).getByRole('button', { name: '취소' }).click()

  await getFolderRow(other, '마산').click()
  await other.getByRole('link', { name: /texts\.dxf/ }).click()
  await waitForDrawing(other)
  expect(await readMarkupCount(other)).toBe(1)
  await expect(getMeasured(other)).toContainText('거리')
  await context.close()
})

test('백업 쪽 마크업이 최근이면 바뀌는 도면 수를 알리고, 기기 것을 그대로 두게 고를 수 있다', async ({
  page,
  browser,
}) => {
  await openFixture(page, 'texts.dxf')
  const context = await browser.newContext({ baseURL: new URL(page.url()).origin })
  const other = await context.newPage()
  await openFixture(other, 'texts.dxf')
  const otherAt = await getSpot(other)
  await drawMarkup(other, '사각형', otherAt(0.1, 0.1), otherAt(0.3, 0.3))
  await drawMarkup(other, '원', otherAt(0.6, 0.6), otherAt(0.7, 0.6))
  expect(await readMarkupCount(other)).toBe(2)

  const at = await getSpot(page)
  await drawMarkup(page, '사각형', at(0.4, 0.4), at(0.6, 0.6))
  await openSettings(page)
  const backup = await saveBackup(page)

  await openSettings(other)
  await chooseBackup(other, backup)
  await expect(getImportDialog(other)).toContainText('이미 있는 도면: 1개')
  await expect(getImportDialog(other)).toContainText('마크업과 측정이 바뀌는 도면: 1개')
  await getImportDialog(other).getByRole('checkbox', { name: '마크업은 이 기기 것을 그대로 두기' }).check()
  await expect(getImportButton(other)).toBeDisabled()
  await getImportDialog(other).getByRole('checkbox').uncheck()
  await getImportButton(other).click()
  await expect(other.getByText('백업을 가져왔어요')).toBeVisible()

  // 보던 도면으로 돌아가도 바뀐 마크업이 보임
  await other.getByRole('link', { name: /texts\.dxf/ }).click()
  await waitForDrawing(other)
  expect(await readMarkupCount(other)).toBe(1)
  await context.close()
})

test.describe('백업을 만드는 사이 설정을 떠나도', () => {
  // 서비스 워커가 대신 받으면 요청을 붙잡을 수 없음
  test.use({ serviceWorkers: 'block' })

  test('파일은 저장된다', async ({ page }) => {
    await openFixture(page, 'basic.dxf')
    await openSettings(page)
    // 누른 뒤에 받는 백업 코드를 붙잡아 만드는 시간을 늘림
    const held: Route[] = []
    await page.route('**/assets/exportBackup-*.js', (route) => void held.push(route))
    const downloading = page.waitForEvent('download')
    await getSettings(page).getByRole('button', { name: '백업 저장' }).click()
    await expect(getSettings(page)).toContainText('백업 파일을 만드는 중이에요')
    await goBack(page)
    await expect(getSettings(page)).toHaveCount(0)
    expect(held).toHaveLength(1)
    await held[0].continue()
    expect((await downloading).suggestedFilename()).toMatch(/^백업-[\d-]+\.zip$/)
    await expect(page.getByText('백업 파일을 저장했어요')).toBeVisible()
  })
})

test('백업이 아닌 파일은 이유를 알리고 아무것도 넣지 않는다', async ({ page }) => {
  await page.goto('/settings')
  await expect(getSettings(page)).toContainText('백업할 도면이 없어요')
  await expect(getSettings(page).getByRole('button', { name: '백업 저장' })).toBeDisabled()
  await chooseBackup(page, { name: '메모.zip', content: Buffer.from('백업이 아닌 글') })
  await expect(page.getByText('이 앱에서 만든 백업이 아니거나 파일이 손상됐어요.', { exact: false })).toBeVisible()
  await expect(getImportDialog(page)).toHaveCount(0)
  await expect(getSettings(page)).toContainText('0개, 0 KB')
})

test('크롬에서는 ZIP을 공유할 수 없어 저장만 보이고, 공유가 되는 기기에서는 공유한 뒤에 백업한 날짜가 바뀐다', async ({
  page,
}) => {
  await openFixture(page, 'basic.dxf')
  await openSettings(page)
  const shareButton = getSettings(page).getByRole('button', { name: '백업 공유' })
  await expect(getSettings(page).getByRole('button', { name: '백업 저장' })).toBeVisible()
  await expect(shareButton).toHaveCount(0)

  await page.addInitScript(() => {
    const shared: string[] = []
    Object.defineProperties(navigator, {
      canShare: { value: () => true },
      share: {
        value: async ({ files }: { files: File[] }) => {
          shared.push(files[0].name)
          document.body.setAttribute('data-shared', shared.join())
          if (shared.length === 1) throw new DOMException('닫음', 'AbortError')
        },
      },
    })
    Reflect.deleteProperty(Navigator.prototype, 'userAgentData')
  })
  await page.reload()
  await shareButton.click()
  await expect(page.locator('body')).toHaveAttribute('data-shared', /^백업-[\d-]+\.zip$/)
  await expect(shareButton).toBeEnabled()
  await expect(getSettings(page)).toContainText('아직 백업하지 않았어요')
  await shareButton.click()
  await expect(getSettings(page)).toContainText(/마지막 백업 \d{4}-\d{2}-\d{2}/)
})
