import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import type { Background, DrawingLayer, LayoutState, Point } from '@/types/engine'
import type { MarkupDraft } from '@/types/markup'
import type { MeasureDraft, Measurement } from '@/types/measure'
import { createStore } from './store'

export const openProgress = createStore(0)
export const background = createStore<Background>('dark')
export const layoutState = createStore<LayoutState>({ layouts: [], activeId: '' })
export const layerList = createStore<DrawingLayer[]>([])
export const cursorPoint = createStore<Point | null>(null)

// 점을 받는 동안에만 있는 값
export const measureDraft = createStore<MeasureDraft | null>(null)
// 지금 배치에 남아 있는 측정
export const measurement = createStore<Measurement | null>(null)

// 마크업을 그리는 동안에만 있는 값
export const markupDraft = createStore<MarkupDraft | null>(null)
// 모형과 모든 배치에 있는 마크업의 수
export const markupCount = createStore(0)
export const isMarkupShown = createStore(true)

// 사용자가 마크업이나 측정을 바꿀 때마다 늘어나는 값. 저장할 때를 알리는 데 씀
export const annotationVersion = createStore(0)

// 다시 그리거나 도면을 닫느라 엔진이 지웠다 되돌리는 것은 바꾼 것으로 세지 않기 위한 값. 도면을 다 열고 저장된 것을 되돌린 뒤부터 닫기 전까지만 켬
let isTracking = false

export function trackAnnotation(isOn: boolean): void {
  isTracking = isOn
}

export function changeAnnotation(): void {
  if (isTracking) annotationVersion.set(annotationVersion.getSnapshot() + 1)
}

// DWG에 있지만 파서가 종류를 몰라 도면 자료에 넣지 못한 객체의 수
export const unknownObjectCount = createStore(0)

// 전체 보기를 100으로 본 배율
export const zoomPercent = createStore(100)

// 마지막으로 전체 보기를 했을 때의 화면
let fitted = { pixelSize: 1, center: { x: 0, y: 0 } }

// 화면의 1px이 도면에서 차지하는 길이
function getPixelSize(): number {
  const { curView } = AcApDocManager.instance
  const from = curView.screenToWorld({ x: 0, y: 0 })
  const to = curView.screenToWorld({ x: 1, y: 0 })
  return Math.hypot(to.x - from.x, to.y - from.y)
}

export function getFittedPixelSize(): number {
  return fitted.pixelSize
}

// 전체 보기를 한 뒤로 옮기거나 확대하지 않았는지
export function isFitted(): boolean {
  const { center } = AcApDocManager.instance.curView
  const pixelSize = getPixelSize()
  const moved = Math.hypot(center.x - fitted.center.x, center.y - fitted.center.y)
  return moved < pixelSize && Math.abs(pixelSize / fitted.pixelSize - 1) < 0.001
}

function updateZoomPercent() {
  zoomPercent.set(Math.round((fitted.pixelSize / getPixelSize()) * 100))
}

export function markFitted(): void {
  const { x, y } = AcApDocManager.instance.curView.center
  fitted = { pixelSize: getPixelSize(), center: { x, y } }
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
  unknownObjectCount.set(0)
}
