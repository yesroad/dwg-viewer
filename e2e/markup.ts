import { expect, type Page } from '@playwright/test'
import { getMeasured, startMeasuring } from './measure.ts'
import { readFrame } from './screen.ts'

type Spot = { x: number; y: number }
type MarkupKind = '구름' | '화살표' | '문자' | '사각형' | '원' | '형광펜'

export const getMarkupButton = (page: Page) => page.getByRole('button', { name: '마크업', exact: true })
export const getMarkupMenu = (page: Page) => page.getByRole('dialog', { name: '마크업' })

// 시험 도면의 테두리 안에서 폭과 높이를 1로 본 자리
export async function getSpot(page: Page) {
  const { left, top, right, bottom } = await readFrame(page)
  return (x: number, y: number): Spot => ({ x: left + (right - left) * x, y: top + (bottom - top) * y })
}

export async function startMarkup(page: Page, kind: MarkupKind) {
  await getMarkupButton(page).click()
  await getMarkupMenu(page).getByRole('button', { name: kind, exact: true }).click()
  await expect(getMarkupMenu(page)).toHaveCount(0)
}

export async function drawMarkup(page: Page, kind: MarkupKind, from: Spot, to: Spot) {
  await startMarkup(page, kind)
  await page.mouse.click(from.x, from.y)
  await page.mouse.click(to.x, to.y)
  await expect(getMarkupButton(page)).toBeEnabled()
}

// 사각형 마크업 하나와 거리 측정 하나
export async function drawMarks(page: Page) {
  const at = await getSpot(page)
  await drawMarkup(page, '사각형', at(0.1, 0.1), at(0.3, 0.3))
  await startMeasuring(page, '거리')
  await page.mouse.click(at(0.1, 0.8).x, at(0.1, 0.8).y)
  await page.mouse.click(at(0.6, 0.8).x, at(0.6, 0.8).y)
  await expect(getMeasured(page)).toContainText('거리')
}

// 누른 자리에 엔진이 띄운 입력 칸에 커서가 올 때까지. 그 전에 친 글자는 빠짐
export async function startTyping(page: Page, { x, y }: Spot) {
  await startMarkup(page, '문자')
  await page.mouse.click(x, y)
  await expect(page.locator('[contenteditable]')).toBeFocused()
}

export async function writeText(page: Page, spot: Spot, text: string) {
  await startTyping(page, spot)
  await page.keyboard.type(text)
  await page.keyboard.press('Enter')
  await expect(getMarkupButton(page)).toBeEnabled()
}

// 메뉴의 "마크업 표시" 옆에 적힌 수
export async function readMarkupCount(page: Page) {
  await getMarkupButton(page).click()
  const row = getMarkupMenu(page).getByText(/^마크업 표시/)
  const count = Number((await row.innerText()).replace(/\D/g, ''))
  await page.keyboard.press('Escape')
  await expect(getMarkupMenu(page)).toHaveCount(0)
  return count
}

// 그림에서 마크업의 주황이나 측정의 파랑이 닿은 가장 바깥 자리와 그림의 크기
export function findMarkEdges(page: Page, png: Buffer, color: 'orange' | 'blue' = 'orange') {
  return page.evaluate(
    async ({ base64, isBlue }) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
      context.drawImage(image, 0, 0)
      const { data } = context.getImageData(0, 0, image.width, image.height)
      const edges = { left: image.width, top: image.height, right: -1, bottom: -1 }
      for (let i = 0; i < data.length; i += 4) {
        const [red, green, blue] = [data[i], data[i + 1], data[i + 2]]
        const isOrangeDot = red > 200 && green > 80 && green < 160 && blue < 80
        const isBlueDot = blue > 150 && blue > red * 1.5 && green < 200
        if (isBlue ? isBlueDot : isOrangeDot) {
          const x = (i / 4) % image.width
          const y = Math.floor(i / 4 / image.width)
          Object.assign(edges, {
            left: Math.min(edges.left, x),
            top: Math.min(edges.top, y),
            right: Math.max(edges.right, x),
            bottom: Math.max(edges.bottom, y),
          })
        }
      }
      return { ...edges, width: image.width, height: image.height }
    },
    { base64: png.toString('base64'), isBlue: color === 'blue' },
  )
}

// 그림에서 마크업의 주황과 측정선의 파랑에 가까운 점의 수. 시험 도면에는 이 색이 없음
export function countMarkColors(page: Page, png: Buffer) {
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    let orange = 0
    let blue = 0
    for (let i = 0; i < data.length; i += 4) {
      const [red, green, bluePart] = [data[i], data[i + 1], data[i + 2]]
      if (red > 200 && green > 80 && green < 160 && bluePart < 80) orange += 1
      if (bluePart > 150 && bluePart > red * 1.5 && green < 200) blue += 1
    }
    return { orange, blue }
  }, png.toString('base64'))
}

// 도면 영역에서 마크업의 주황에 가까운 점의 수
export async function countMarkupInk(page: Page) {
  return (await countMarkColors(page, await page.locator('canvas').first().screenshot())).orange
}

// 기기에 저장된 그 도면의 기록
export function readStored(page: Page) {
  return page.evaluate(async () => {
    const hash = location.pathname.split('/').pop() ?? ''
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('cad-util')
      request.onsuccess = () => resolve(request.result)
    })
    const get = (store: string) =>
      new Promise<unknown>((resolve) => {
        const request = db.transaction(store).objectStore(store).get(hash)
        request.onsuccess = () => resolve(request.result)
      })
    const [annotation, content] = await Promise.all([get('annotations'), get('contents')])
    db.close()
    const digest = await crypto.subtle.digest('SHA-256', content as ArrayBuffer)
    const contentHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
    return { hash, contentHash, annotation: annotation as { updatedAt: string; markups: unknown[] } | undefined }
  })
}
