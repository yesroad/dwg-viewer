import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import type { Background, DrawingLayer, LayoutState, Point } from '@/types/engine'
import { createStore } from './store'

export const openProgress = createStore(0)
export const background = createStore<Background>('dark')
export const layoutState = createStore<LayoutState>({ layouts: [], activeId: '' })
export const layerList = createStore<DrawingLayer[]>([])
export const cursorPoint = createStore<Point | null>(null)

// 전체 보기를 100으로 본 배율
export const zoomPercent = createStore(100)

let fittedPixelSize = 1

// 화면의 1px이 도면에서 차지하는 길이
function getPixelSize(): number {
  const { curView } = AcApDocManager.instance
  const from = curView.screenToWorld({ x: 0, y: 0 })
  const to = curView.screenToWorld({ x: 1, y: 0 })
  return Math.hypot(to.x - from.x, to.y - from.y)
}

export function getFittedPixelSize(): number {
  return fittedPixelSize
}

function updateZoomPercent() {
  zoomPercent.set(Math.round((fittedPixelSize / getPixelSize()) * 100))
}

export function markFitted(): void {
  fittedPixelSize = getPixelSize()
  updateZoomPercent()
}

export function setupStatus(): void {
  const { events } = AcApDocManager.instance.curView
  events.mouseMove.addEventListener(({ x, y }) => cursorPoint.set({ x, y }))
  events.viewChanged.addEventListener(updateZoomPercent)
}

// 다음 도면을 여는 화면에 앞 도면의 값이 잠깐 보이는 것 방지
export function resetStatus(): void {
  openProgress.set(0)
  cursorPoint.set(null)
}
