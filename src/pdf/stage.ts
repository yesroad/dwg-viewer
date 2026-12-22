import type { PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { PAGE_REDRAW_DELAY_MS, WIDE_DRAWING_RATIO } from '@/constants/limits'
import { createStore } from '@/engine/store'
import type { Drag, Region } from '@/types/engine'
import type { PageView, Size, TextLine } from '@/types/pdf'
import { dragPage, fitPage, getVisiblePart, isZoomed, resizePage, showLine } from '@/utils/pageView'
import { createLayer, type Layer } from './layer'

// 찾은 글자와, 창에서 서랍에 가리지 않고 보이는 오른쪽 끝(px)
export type Target = { line: TextLine; visibleRight: number }

const EMPTY_PAGE: Size = { width: 1, height: 1 }

function getSize({ clientWidth, clientHeight }: HTMLElement): Size {
  return { width: clientWidth, height: clientHeight }
}

function append(parent: HTMLElement, className: string): HTMLElement {
  const element = document.createElement('div')
  element.className = `absolute top-0 left-0 ${className}`
  parent.append(element)
  return element
}

// 쪽 하나를 보여 주는 자리. 쪽 전체를 그린 그림 위에, 확대해 보는 부분만 화면에 맞춰 다시 그린 그림을 얹음
export function createStage(host: HTMLElement, onError: (error: unknown) => void) {
  // 전체 보기를 100으로 본 배율
  const zoomPercent = createStore(100)
  // 쪽을 읽기 시작할 때부터 다 그릴 때까지. 첫 쪽을 다 그리기 전에도 그리는 중으로 봄
  const isDrawing = createStore(true)

  const root = append(host, 'size-full overflow-hidden')
  // 다 그릴 때까지 보이는 빈 종이
  const sheet = append(root, 'origin-top-left bg-white')
  const whole = createLayer(root)
  const detail = createLayer(root)
  const mark = append(root, 'rounded-sm bg-primary/15 outline-2 outline-primary')

  let page: PDFPageProxy | undefined
  let size = EMPTY_PAGE
  let stage = getSize(root)
  let view = fitPage(stage, size)
  let marked: Region | undefined
  // 쪽 전체를 그렸을 때의 화면 크기. 달라지면 다시 그림
  let wholeStage: Size | undefined
  let workCount = 0
  let redrawTimer: number | undefined

  const place = () => {
    sheet.hidden = !page
    sheet.style.width = `${size.width}px`
    sheet.style.height = `${size.height}px`
    sheet.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`
    whole.place(view)
    detail.place(view)
    mark.hidden = !marked
    if (marked) {
      mark.style.width = `${marked.width * view.scale}px`
      mark.style.height = `${marked.height * view.scale}px`
      mark.style.transform = `translate(${view.x + marked.x * view.scale}px, ${view.y + marked.y * view.scale}px)`
    }
    zoomPercent.set(Math.round((view.scale / fitPage(stage, size).scale) * 100))
  }

  const track = async <T>(work: Promise<T>): Promise<T> => {
    workCount += 1
    isDrawing.set(true)
    try {
      return await work
    } finally {
      workCount -= 1
      isDrawing.set(workCount > 0)
    }
  }

  const draw = async (target: PDFPageProxy, layer: Layer, layerView: PageView): Promise<boolean> => {
    const pixelRatio = window.devicePixelRatio
    const part = getVisiblePart(layerView, stage, size, pixelRatio)
    try {
      const isDrawn = await track(layer.draw(target, layerView, part, pixelRatio))
      if (isDrawn) place()
      return isDrawn
    } catch (error) {
      onError(error)
      return false
    }
  }

  // 확대해 보는 부분부터 그리고 쪽 전체는 그 뒤에. 쪽 전체를 다 그렸으면 true
  const redraw = async (): Promise<boolean> => {
    const target = page
    if (!target) return false
    if (isZoomed(view, fitPage(stage, size))) await draw(target, detail, view)
    else detail.clear()
    if (page !== target || wholeStage === stage) return false
    wholeStage = stage
    return draw(target, whole, fitPage(stage, size))
  }

  const move = (next: PageView) => {
    view = next
    place()
    detail.cancel()
    clearTimeout(redrawTimer)
    redrawTimer = window.setTimeout(() => void redraw(), PAGE_REDRAW_DELAY_MS)
  }

  const getView = ({ line, visibleRight }: Target): PageView =>
    showLine(line, stage, size, Math.max(0, root.getBoundingClientRect().right - visibleRight))

  // 다른 쪽이면 빈 종이부터 보여 주고 그림. 읽지 못한 쪽(undefined)이면 비워 둠. 쪽 전체를 다 그렸으면 true
  const show = async (next: PDFPageProxy | undefined, target?: Target): Promise<boolean> => {
    marked = target?.line.region
    if (page && page === next) {
      if (target) move(getView(target))
      else place()
      return false
    }
    const before = page
    clearTimeout(redrawTimer)
    whole.clear()
    detail.clear()
    // 넘긴 쪽의 자료를 비움. 두면 큰 도면 몇 쪽만 넘겨도 휴대폰의 메모리가 모자라는 문제
    before?.cleanup()
    page = next
    size = next?.getViewport({ scale: 1 }) ?? EMPTY_PAGE
    view = target ? getView(target) : fitPage(stage, size)
    wholeStage = undefined
    place()
    return redraw()
  }

  const observer = new ResizeObserver(() => {
    const before = stage
    const after = getSize(root)
    if (before.width === after.width && before.height === after.height) return
    stage = after
    move(resizePage(view, before, after, size))
  })
  observer.observe(root)

  return {
    zoomPercent,
    isDrawing,
    track,
    show,
    fit: () => move(fitPage(stage, size)),
    drag: (drag: Drag) => move(dragPage(view, drag, stage, size)),
    isWide: () => size.width > size.height * WIDE_DRAWING_RATIO,
    clearMark: () => {
      marked = undefined
      place()
    },
    // 쪽 전체를 그린 그림
    getCanvas: whole.getCanvas,
    close: () => {
      observer.disconnect()
      clearTimeout(redrawTimer)
      whole.clear()
      detail.clear()
      root.remove()
    },
  }
}
