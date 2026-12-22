import { expect, test } from 'vitest'
import type { PageView } from '@/types/pdf'
import { dragPage, fitPage, getVisiblePart, isZoomed, resizePage, showLine } from './pageView'

const STAGE = { width: 1000, height: 600 }
const PAGE = { width: 1000, height: 1200 }
const CENTER = { x: 500, y: 300 }

const zoom = (view: PageView, scale: number, at = CENTER) => dragPage(view, { from: at, to: at, scale }, STAGE, PAGE)
const move = (view: PageView, x: number, y: number) =>
  dragPage(view, { from: { x: 0, y: 0 }, to: { x, y }, scale: 1 }, STAGE, PAGE)

test('쪽 전체가 들어오게 맞추고 남는 쪽은 가운데로', () => {
  expect(fitPage(STAGE, PAGE)).toEqual({ x: 250, y: 0, scale: 0.5 })
  expect(fitPage(STAGE, { width: 4000, height: 600 })).toEqual({ x: 0, y: 225, scale: 0.25 })
})

test('확대해도 손가락 아래에 있던 곳은 그 자리', () => {
  const at = { x: 400, y: 200 }
  const view = zoom(fitPage(STAGE, PAGE), 3, at)
  expect(view.scale).toBe(1.5)
  // 쪽에서 (300, 400)이던 곳
  expect(view.x + 300 * view.scale).toBeCloseTo(at.x)
  expect(view.y + 400 * view.scale).toBeCloseTo(at.y)
})

test('전체 보기보다 작아지지 않고, 다 줄이면 가운데로 돌아옴', () => {
  const view = move(zoom(fitPage(STAGE, PAGE), 4), 5000, -5000)
  expect(zoom(view, 0.01)).toEqual(fitPage(STAGE, PAGE))
  expect(move(fitPage(STAGE, PAGE), 300, 200)).toEqual(fitPage(STAGE, PAGE))
})

test('조금씩 줄일 때 한 번에 크게 튀지 않음', () => {
  let view = move(zoom(fitPage(STAGE, PAGE), 4), 5000, 5000)
  while (isZoomed(view, fitPage(STAGE, PAGE))) {
    const next = zoom(view, 0.99)
    expect(Math.hypot(next.x - view.x, next.y - view.y)).toBeLessThan(40)
    view = next
  }
  expect(view).toEqual(fitPage(STAGE, PAGE))
})

test('확대하면 가장자리를 화면 가운데까지 끌어올 수 있고, 그보다 멀리는 못 보냄', () => {
  const view = zoom(fitPage(STAGE, PAGE), 4)
  expect(move(view, 9999, 9999)).toMatchObject({ x: 500, y: 300 })
  expect(move(view, -9999, -9999)).toMatchObject({ x: 500 - 2000, y: 300 - 2400 })
})

test('가장 큰 배율을 넘지 않음. 작은 쪽도 전체 보기의 네 배까지는 커짐', () => {
  expect(zoom(fitPage(STAGE, PAGE), 1000).scale).toBe(10)
  const small = { width: 100, height: 60 }
  const drag = { from: CENTER, to: CENTER, scale: 1000 }
  expect(dragPage(fitPage(STAGE, small), drag, STAGE, small).scale).toBe(40)
})

test('화면 크기가 바뀌면 전체 보기는 다시 맞추고, 확대한 화면은 가운데를 지킴', () => {
  const turned = { width: 600, height: 1000 }
  expect(resizePage(fitPage(STAGE, PAGE), STAGE, turned, PAGE)).toEqual(fitPage(turned, PAGE))
  const view = zoom(fitPage(STAGE, PAGE), 4)
  const resized = resizePage(view, STAGE, turned, PAGE)
  expect(resized.scale).toBe(view.scale)
  expect((300 - resized.x) / resized.scale).toBeCloseTo((500 - view.x) / view.scale)
  expect((500 - resized.y) / resized.scale).toBeCloseTo((300 - view.y) / view.scale)
})

test('찾은 글자는 읽히는 크기로 키워 가운데에. 서랍이 가리면 보이는 곳의 가운데에', () => {
  const line = { text: '사무실', region: { x: 900, y: 600, width: 30, height: 6 }, letterHeight: 6 }
  const view = showLine(line, STAGE, PAGE, 0)
  expect(view.scale).toBeCloseTo(2)
  expect(view.x + 915 * view.scale).toBeCloseTo(500)
  expect(view.y + 603 * view.scale).toBeCloseTo(300)
  expect(showLine(line, STAGE, PAGE, 300).x + 915 * view.scale).toBeCloseTo(350)
})

test('큰 글자는 전체 보기 그대로. 서랍이 가리면 꺼내 보일 만큼 확대', () => {
  const page = { width: 1000, height: 600 }
  const line = { text: '평면도', region: { x: 900, y: 20, width: 90, height: 40 }, letterHeight: 40 }
  expect(showLine(line, STAGE, page, 0)).toEqual(fitPage(STAGE, page))
  const view = showLine(line, STAGE, page, 300)
  expect(view.x + 990 * view.scale).toBeLessThan(700)
})

test('화면에 보이는 부분만 기기의 px에 맞춰 잘라 냄', () => {
  expect(getVisiblePart({ x: 250, y: 0, scale: 0.5 }, STAGE, PAGE, 2)).toEqual({
    x: 500,
    y: 0,
    width: 1000,
    height: 1200,
  })
  expect(getVisiblePart({ x: -100.3, y: 50.4, scale: 2 }, STAGE, PAGE, 1)).toEqual({
    x: 0,
    y: 50,
    width: 1000,
    height: 550,
  })
})
