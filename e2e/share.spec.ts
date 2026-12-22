import { readFile } from 'node:fs/promises'
import { expect, test, type CDPSession, type Page } from '@playwright/test'
import { addFolder, enterFolder, OPENABLE_FORMATS_TEXT } from './library.ts'
import { waitForDrawing } from './screen.ts'

type SharedFile = { name: string; content: string | Buffer }

const readFixture = (name: string) => readFile(`src/test/fixtures/${name}`)

// 앱이 꺼져 있다가 공유로 켜질 때처럼 서비스 워커를 멈춤
async function stopServiceWorker(cdp: CDPSession) {
  const stopped = new Promise<void>((resolve) => {
    cdp.on('ServiceWorker.workerVersionUpdated', ({ versions }) => {
      if (versions.length > 0 && versions.every(({ runningStatus }) => runningStatus === 'stopped')) resolve()
    })
  })
  await cdp.send('ServiceWorker.enable')
  await cdp.send('ServiceWorker.stopAllWorkers')
  await stopped
}

// 안드로이드 크롬이 앱 정보 파일의 공유 대상을 읽고 보내는 것과 같은 요청. 형식 이름은 보내는 앱이 도면을 모를 때 붙이는 것
async function share(page: Page, files: SharedFile[], text = '') {
  const cdp = await page.context().newCDPSession(page)
  const { errors, data } = await cdp.send('Page.getAppManifest')
  // 받을 형식을 잘못 적으면 크롬이 공유 대상을 통째로 버리고 여기에만 남김
  expect(errors).toEqual([])

  await page.evaluate(({ action, method, enctype, params }) => {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<form id="share" action="${action}" method="${method}" enctype="${enctype}">
        <input name="${params.text}" /><input name="${params.files[0].name}" type="file" multiple />
      </form>`,
    )
  }, JSON.parse(data!).share_target)
  await page.locator('#share input:not([type])').fill(text)
  await page
    .locator('#share input[type="file"]')
    .setInputFiles(
      files.map(({ name, content }) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(content) })),
    )
  // 받은 파일이 서버로 나가지 않고 기기 안에서만 처리되는지 보려고 끊는 연결
  await page.context().setOffline(true)
  await stopServiceWorker(cdp)
  await page.locator('#share').evaluate((form: HTMLFormElement, isEmpty) => {
    // 고르지 않은 파일 칸은 이름 없는 빈 파일로 보내지기 때문
    if (isEmpty) form.querySelector('[type="file"]')?.remove()
    form.submit()
  }, files.length === 0)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => navigator.serviceWorker.controller)
})

test('공유로 받은 도면은 보던 폴더와 상관없이 폴더 없이 들어가고 바로 열린다', async ({ page }) => {
  await addFolder(page, '현장')
  await enterFolder(page, '현장')

  await share(page, [{ name: '1층 평면도.dxf', content: await readFixture('basic.dxf') }], '도면 보냅니다')
  await waitForDrawing(page)
  await expect(page).toHaveURL(/\/viewer\/[0-9a-f]{64}$/)
  await expect(page.getByRole('heading', { name: '1층 평면도.dxf' })).toBeVisible()
  await expect(page.getByRole('link', { name: /1층 평면도\.dxf/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^현장 (?!폴더 메뉴)/ })).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL('/')
})

test('여러 개를 공유로 받으면 목록에 넣고, 도면이 아닌 파일은 빼고 알린다', async ({ page }) => {
  await share(page, [
    { name: '1층 평면도.dxf', content: await readFixture('basic.dxf') },
    { name: '2층 평면도.dxf', content: await readFixture('numbers.dxf') },
    { name: '현장 사진.jpg', content: '사진' },
  ])
  await expect(page.getByText('도면 2개를 추가했어요')).toBeVisible()
  await expect(page.getByText(`1개는 ${OPENABLE_FORMATS_TEXT} 파일이 아니라서 뺐어요.`)).toBeVisible()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', { name: /[12]층 평면도\.dxf/ })).toHaveCount(2)
})

test('도면이 아닌 파일을 공유로 받으면 목록에 넣지 않고 알린다', async ({ page }) => {
  await share(page, [{ name: '현장 사진.jpg', content: '사진' }])
  await expect(page.getByText(`${OPENABLE_FORMATS_TEXT} 파일만 열 수 있어요.`)).toBeVisible()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
})

test('파일 없이 글만 공유로 받으면 저장한 뒤 열라고 한 번만 알린다', async ({ page }) => {
  await share(page, [], '도면 링크')
  const notice = page.getByText('공유한 파일을 받지 못했어요')
  await expect(notice).toBeVisible()
  await expect(page).toHaveURL('/')

  await page.reload()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
  await expect(notice).toHaveCount(0)
})

test('저장 공간이 모자라 받지 못해도 앱을 열어 알리고, 앞에 받은 도면을 대신 열지 않는다', async ({
  page,
  baseURL,
}) => {
  const cdp = await page.context().newCDPSession(page)
  await page.evaluate(async () => {
    const left = new FormData()
    left.append('files', new File(['앞에 받은 내용'], '앞에 받은 도면.dxf'))
    await (await caches.open('shared-files')).put('/share', new Response(left))
  })
  await cdp.send('Storage.overrideQuotaForOrigin', { origin: baseURL!, quotaSize: 1 })

  await share(page, [{ name: '1층 평면도.dxf', content: await readFixture('basic.dxf') }])
  await expect(page.getByText('공유한 파일을 받지 못했어요')).toBeVisible()
  await expect(page.getByText('도면이 없어요', { exact: true })).toBeVisible()
})
