import { RenderingCancelledException, type PDFPageProxy, type RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { releaseCanvas } from '@/engine/canvas'
import type { Region } from '@/types/engine'
import type { PageView } from '@/types/pdf'

// getContext를 먼저 부르지 않음. PDF.js가 정하는 그리기 설정이 먹지 않게 됨
function createPicture(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.className = 'absolute top-0 left-0 max-w-none origin-top-left will-change-transform'
  return canvas
}

// 쪽의 한 부분을 그린 그림 한 장. 새로 그리는 동안에는 앞 그림을 그대로 보여 줌
export function createLayer(host: HTMLElement) {
  let canvas = createPicture(0, 0)
  // 그림의 왼쪽 위에서 쪽의 왼쪽 위까지와 배율(기기의 px)
  let drawn: PageView = { x: 0, y: 0, scale: 1 }
  let task: RenderTask | undefined
  host.append(canvas)

  const place = ({ x, y, scale }: PageView) => {
    const ratio = scale / drawn.scale
    canvas.style.transform = `translate(${x - drawn.x * ratio}px, ${y - drawn.y * ratio}px) scale(${ratio})`
  }

  const cancel = () => {
    task?.cancel()
    task = undefined
  }

  const clear = () => {
    cancel()
    releaseCanvas(canvas)
  }

  // 다 그렸으면 true, 그리는 사이에 그만두었으면 false. part는 화면에서 그림이 놓일 범위(기기의 px)
  const draw = async (page: PDFPageProxy, view: PageView, part: Region, pixelRatio: number): Promise<boolean> => {
    cancel()
    const next = createPicture(part.width, part.height)
    const origin = {
      x: view.x * pixelRatio - part.x,
      y: view.y * pixelRatio - part.y,
      scale: view.scale * pixelRatio,
    }
    const viewport = page.getViewport({ scale: origin.scale, offsetX: origin.x, offsetY: origin.y })
    const current = page.render({ canvas: next, viewport })
    task = current
    try {
      await current.promise
    } catch (error) {
      releaseCanvas(next)
      if (error instanceof RenderingCancelledException) return false
      throw error
    }
    if (task !== current) {
      releaseCanvas(next)
      return false
    }
    canvas.replaceWith(next)
    releaseCanvas(canvas)
    canvas = next
    drawn = origin
    return true
  }

  return { getCanvas: () => canvas, place, cancel, clear, draw }
}

export type Layer = ReturnType<typeof createLayer>
