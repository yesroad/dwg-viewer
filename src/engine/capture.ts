import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { IMAGE_MARGIN_RATIO, THUMBNAIL_WIDTH } from '@/constants/limits'
import type { Box, CaptureRange, Region } from '@/types/engine'
import type { MarkOptions } from '@/types/export'
import { addMargin, intersectRegions, unionRegions } from '@/utils/region'
import { getMarksRegion } from './markBounds'
import { drawMarks } from './marks'
import { getDrawingExtents, waitUntilDrawn } from './view'

const THUMBNAIL_RATIO = 3 / 2
const THUMBNAIL_PADDING = 1.1
// 목록의 크기로 바로 그리면 선끼리 뭉쳐, 크게 그린 뒤 줄이는 배수
const THUMBNAIL_OVERSAMPLING = 4
// 저장하고 인쇄할 큰 그림을 GPU가 아닌 일반 메모리에 두는 값. GPU에 둔 채 PNG로 바꾸면 안드로이드 에뮬레이터의 크롬이 그 메모리를 돌려주지 않고, 그 뒤로 도면을 여는 시간이 몇 배로 늘어나는 문제.
// 목록의 작은 그림에 쓰지 않는 것은 사파리가 줄여 그린 선이 어두워지기 때문
const LARGE_IMAGE_SETTINGS: CanvasRenderingContext2DSettings = { willReadFrequently: true }

function createCanvas(width: number, height: number, settings?: CanvasRenderingContext2DSettings) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d', settings)
  if (!context) throw new Error('이 브라우저에서는 이미지를 만들 수 없어요.')
  return { canvas, context }
}

// 엔진의 이미지 저장 함수를 쓰지 않는 것은 배치의 뷰포트 안을 그리지 않기 때문. 화면에 그리는 함수를 화면 크기의 조각마다 불러 이어 붙이는 방식
function drawRegion(
  region: Region,
  longSide: number,
  settings?: CanvasRenderingContext2DSettings,
  marks?: MarkOptions | null,
): HTMLCanvasElement {
  const { curView } = AcApDocManager.instance
  const { width, height, internalCamera, activeLayoutView, cadScene } = curView
  const screen = curView.renderer.internalRenderer.domElement
  const scale = longSide / Math.max(region.width, region.height)
  const { canvas, context } = createCanvas(region.width * scale, region.height * scale, settings)
  const { zoom, left, right, top, bottom } = internalCamera
  // 엔진은 카메라의 배율로 촘촘한 점선을 실선으로 바꿀지, 해치 선을 얼마나 굵게 할지 정함. 이미지에서 커지는 만큼 배율과 폭을 함께 키워, 보이는 범위는 그대로 두고 배율만 맞춤
  const growth = (width * scale) / screen.width
  Object.assign(internalCamera, {
    zoom: zoom * growth,
    left: left * growth,
    right: right * growth,
    top: top * growth,
    bottom: bottom * growth,
  })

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
  Object.assign(internalCamera, { zoom, left, right, top, bottom })
  internalCamera.clearViewOffset()
  curView.isDirty = true
  if (marks) drawMarks(context, region, scale, marks)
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

// 도면 좌표의 범위가 화면에서 차지하는 자리
export function toScreenRegion({ min, max }: Box): Region {
  const { curView } = AcApDocManager.instance
  const from = curView.worldToScreen({ x: min.x, y: max.y })
  const to = curView.worldToScreen({ x: max.x, y: min.y })
  return { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y }
}

function getDrawingRegion(): Region | undefined {
  const extents = getDrawingExtents()
  if (!extents) return undefined

  const region = toScreenRegion(extents)
  // 점 하나뿐인 도면은 배율을 정할 크기가 없음
  return Math.max(region.width, region.height) > 0 ? region : undefined
}

// 도면과, 넣기로 한 마크업과 측정을 모두 감싸는 범위. 도면 밖 빈 곳에 적은 메모가 잘리지 않게 함
function getWholeRegion(hasMarks: boolean): Region | undefined {
  const drawing = getDrawingRegion()
  if (!hasMarks) return drawing
  const join = (marks?: Region) => (drawing && marks ? unionRegions(drawing, marks) : (drawing ?? marks))
  // 범위가 화면보다 넓으면 글 상자를 그 배수만큼 크게 그려, 먼저 잰 범위로 배수를 정함
  const first = join(getMarksRegion(1))
  const { width, height } = getViewRegion()
  return join(getMarksRegion(first ? Math.max(1, first.width / width, first.height / height) : 1))
}

// 전체는 도면 둘레에 여백을 둔 범위. 빈 도면이면 보이는 범위 그대로
export function getCaptureRegion(range: CaptureRange, hasMarks: boolean): Region {
  const whole = range === 'drawing' ? getWholeRegion(hasMarks) : undefined
  return whole ? addMargin(whole, IMAGE_MARGIN_RATIO) : getViewRegion()
}

// 보이는 범위 가운데 도면과 넣기로 한 마크업이 있는 부분. 둘 다 화면 밖에 있으면 보이는 범위 그대로
function getVisibleDrawingRegion(hasMarks: boolean): Region {
  const view = getViewRegion()
  const whole = getWholeRegion(hasMarks)
  return (whole && intersectRegions(view, addMargin(whole, IMAGE_MARGIN_RATIO))) ?? view
}

export async function captureImage(range: CaptureRange, longSide: number, marks: MarkOptions | null): Promise<Blob> {
  await waitUntilDrawn()
  return toPng(drawRegion(getCaptureRegion(range, marks !== null), longSide, LARGE_IMAGE_SETTINGS, marks))
}

// 도곽 한 장처럼 정해진 범위를 여백 없이
export async function captureBox(box: Box, longSide: number, marks: MarkOptions | null): Promise<Blob> {
  await waitUntilDrawn()
  return toPng(drawRegion(toScreenRegion(box), longSide, LARGE_IMAGE_SETTINGS, marks))
}

// 바탕을 비우고 마크업과 측정만 그린 그림
export function captureMarks(region: Region, longSide: number, marks: MarkOptions): Promise<Blob> {
  const scale = longSide / Math.max(region.width, region.height)
  const { canvas, context } = createCanvas(region.width * scale, region.height * scale, LARGE_IMAGE_SETTINGS)
  drawMarks(context, region, scale, marks)
  return toPng(canvas)
}

export async function captureMonochromeView(longSide: number, marks: MarkOptions | null): Promise<Blob> {
  const { curView } = AcApDocManager.instance
  const { readingModeEnabled } = curView
  await waitUntilDrawn()
  curView.setReadingMode(true)
  const canvas = drawRegion(getVisibleDrawingRegion(marks !== null), longSide, LARGE_IMAGE_SETTINGS, marks)
  curView.setReadingMode(readingModeEnabled)
  return toPng(canvas)
}

export async function captureThumbnail(): Promise<Blob | null> {
  const drawing = getDrawingRegion()
  if (!drawing) return null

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
