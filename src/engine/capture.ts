import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { THUMBNAIL_WIDTH } from '@/constants/limits'
import { getDrawingExtents, waitUntilDrawn } from './view'

// 도면 영역의 왼쪽 위를 원점으로 본 범위(px). 화면에 안 보이는 곳까지 넓게 잡아도 됨
type Region = { x: number; y: number; width: number; height: number }

const THUMBNAIL_RATIO = 3 / 2
const THUMBNAIL_PADDING = 1.1
// 목록의 크기로 바로 그리면 선끼리 뭉쳐, 크게 그린 뒤 줄이는 배수
const THUMBNAIL_OVERSAMPLING = 4

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이 브라우저에서는 이미지를 만들 수 없어요.')
  return { canvas, context }
}

// 엔진의 이미지 저장 함수를 쓰지 않는 것은 배치의 뷰포트 안을 그리지 않기 때문. 화면에 그리는 함수를 화면 크기의 조각마다 불러 이어 붙이는 방식
function drawRegion(region: Region, longSide: number): HTMLCanvasElement {
  const { curView } = AcApDocManager.instance
  const { width, height, internalCamera, activeLayoutView, cadScene } = curView
  const screen = curView.renderer.internalRenderer.domElement
  const scale = longSide / Math.max(region.width, region.height)
  const { canvas, context } = createCanvas(region.width * scale, region.height * scale)

  for (let y = 0; y < canvas.height; y += screen.height) {
    for (let x = 0; x < canvas.width; x += screen.width) {
      internalCamera.setViewOffset(
        width * scale,
        height * scale,
        region.x * scale + x,
        region.y * scale + y,
        screen.width,
        screen.height,
      )
      activeLayoutView.render(cadScene)
      context.drawImage(screen, x, y)
    }
  }
  internalCamera.clearViewOffset()
  curView.isDirty = true
  return canvas
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((image) => {
      if (image) resolve(image)
      else reject(new Error('이 기기에서 만들 수 있는 크기를 넘었어요.'))
      // 크기를 0으로 줄이는 것은 사파리가 다 쓴 캔버스의 메모리를 늦게 돌려주기 때문
      canvas.width = 0
      canvas.height = 0
    }, 'image/png')
  })
}

function getViewRegion(): Region {
  const { width, height } = AcApDocManager.instance.curView
  return { x: 0, y: 0, width, height }
}

function getDrawingRegion(): Region | undefined {
  const { curView } = AcApDocManager.instance
  const extents = getDrawingExtents()
  if (!extents) return undefined

  const from = curView.worldToScreen({ x: extents.min.x, y: extents.max.y })
  const to = curView.worldToScreen({ x: extents.max.x, y: extents.min.y })
  return { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y }
}

export async function captureView(longSide: number): Promise<Blob> {
  await waitUntilDrawn()
  return toPng(drawRegion(getViewRegion(), longSide))
}

export async function captureMonochromeView(longSide: number): Promise<Blob> {
  const { curView } = AcApDocManager.instance
  const { readingModeEnabled } = curView
  await waitUntilDrawn()
  curView.setReadingMode(true)
  const canvas = drawRegion(getViewRegion(), longSide)
  curView.setReadingMode(readingModeEnabled)
  return toPng(canvas)
}

export async function captureThumbnail(): Promise<Blob | null> {
  const drawing = getDrawingRegion()
  // 점 하나뿐인 도면은 비율을 정할 크기가 없음
  if (!drawing || Math.max(drawing.width, drawing.height) === 0) return null

  const width = Math.max(drawing.width, drawing.height * THUMBNAIL_RATIO) * THUMBNAIL_PADDING
  const height = width / THUMBNAIL_RATIO
  const x = drawing.x - (width - drawing.width) / 2
  const y = drawing.y - (height - drawing.height) / 2
  const large = drawRegion({ x, y, width, height }, THUMBNAIL_WIDTH * THUMBNAIL_OVERSAMPLING)

  const { canvas, context } = createCanvas(THUMBNAIL_WIDTH, THUMBNAIL_WIDTH / THUMBNAIL_RATIO)
  context.imageSmoothingQuality = 'high'
  context.drawImage(large, 0, 0, canvas.width, canvas.height)
  return toPng(canvas)
}
