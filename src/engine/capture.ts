import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { IMAGE_MARGIN_RATIO, THUMBNAIL_HEIGHT, THUMBNAIL_WIDTH } from '@/constants/limits'
import type { Box, CaptureRange, Region } from '@/types/engine'
import type { MarkOptions } from '@/types/export'
import { addMargin, intersectRegions, unionRegions } from '@/utils/region'
import { createCanvas, toPng } from './canvas'
import { getMarksRegion } from './markBounds'
import { drawMarks } from './marks'
import { drawEveryText } from './textBatch'
import { getDrawingExtents, relinkPatternZoom, waitUntilDrawn } from './view'

const THUMBNAIL_RATIO = THUMBNAIL_WIDTH / THUMBNAIL_HEIGHT
const THUMBNAIL_PADDING = 1.1
// 목록의 크기로 바로 그리면 선끼리 뭉쳐, 크게 그린 뒤 줄이는 배수
const THUMBNAIL_OVERSAMPLING = 4
// 화면의 그림을 줄여 쓸 수 있는 배수. 이보다 작으면 선끼리 뭉치고, 크면 선이 흐려짐. 휴대폰을 세로로 들면 3.0~3.7
const SCREEN_OVERSAMPLING = { min: 2.5, max: 5 }
// 저장하고 인쇄할 큰 그림을 GPU가 아닌 일반 메모리에 두는 값. GPU에 둔 채 PNG로 바꾸면 안드로이드 에뮬레이터의 크롬이 그 메모리를 돌려주지 않고, 그 뒤로 도면을 여는 시간이 몇 배로 늘어나는 문제.
// 목록의 작은 그림에 쓰지 않는 것은 사파리가 줄여 그린 선이 어두워지기 때문
const LARGE_IMAGE_SETTINGS: CanvasRenderingContext2DSettings = { willReadFrequently: true }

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

  // 화면에서는 점보다 작아 빼는 문자도 그림에는 모두 넣음. 빼면 문자가 촘촘한 곳이 그림에서 비어 보임
  drawEveryText(true)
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
  drawEveryText(false)
  Object.assign(internalCamera, { zoom, left, right, top, bottom })
  internalCamera.clearViewOffset()
  curView.isDirty = true
  if (marks) drawMarks(context, region, scale, marks)
  return canvas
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
function getWholeRegion(marks: MarkOptions | null): Region | undefined {
  const drawing = getDrawingRegion()
  if (!marks) return drawing
  const { unit } = marks
  const join = (marked?: Region) => (drawing && marked ? unionRegions(drawing, marked) : (drawing ?? marked))
  // 범위가 화면보다 넓으면 글 상자를 그 배수만큼 크게 그려, 먼저 잰 범위로 배수를 정함
  const first = join(getMarksRegion(unit, 1))
  const { width, height } = getViewRegion()
  return join(getMarksRegion(unit, first ? Math.max(1, first.width / width, first.height / height) : 1))
}

// 전체는 도면 둘레에 여백을 둔 범위. 빈 도면이면 보이는 범위 그대로
export function getCaptureRegion(range: CaptureRange, marks: MarkOptions | null): Region {
  const whole = range === 'drawing' ? getWholeRegion(marks) : undefined
  return whole ? addMargin(whole, IMAGE_MARGIN_RATIO) : getViewRegion()
}

// 보이는 범위 가운데 도면과 넣기로 한 마크업이 있는 부분. 둘 다 화면 밖에 있으면 보이는 범위 그대로
function getVisibleDrawingRegion(marks: MarkOptions | null): Region {
  const view = getViewRegion()
  const whole = getWholeRegion(marks)
  return (whole && intersectRegions(view, addMargin(whole, IMAGE_MARGIN_RATIO))) ?? view
}

export async function captureImage(range: CaptureRange, longSide: number, marks: MarkOptions | null): Promise<Blob> {
  await waitUntilDrawn()
  return toPng(drawRegion(getCaptureRegion(range, marks), longSide, LARGE_IMAGE_SETTINGS, marks))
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
  relinkPatternZoom()
  const canvas = drawRegion(getVisibleDrawingRegion(marks), longSide, LARGE_IMAGE_SETTINGS, marks)
  curView.setReadingMode(readingModeEnabled)
  return toPng(canvas)
}

// 화면에 보일 그림을 그려 그 자리에서 잘라 냄. 큰 도면은 한 번 그리는 데 오래 걸려, 썸네일을 따로 그리면 도면이 그만큼 늦게 보이는 문제
function cutScreen({ x, y, width, height }: Region, scale: number): HTMLCanvasElement {
  const { curView } = AcApDocManager.instance
  const screen = curView.renderer.internalRenderer.domElement
  const { canvas, context } = createCanvas(width * scale, height * scale)
  // 이 그림이 화면에 그대로 보이므로 엔진이 또 그리지 않게 함
  curView.isDirty = curView.activeLayoutView.render(curView.cadScene)
  curView.isHtmlDirty = true
  // 도면 둘레의 여백은 화면 밖으로 나갈 수 있어, 화면 구석의 바탕색으로 먼저 채움
  context.drawImage(screen, 0, 0, 1, 1, 0, 0, canvas.width, canvas.height)
  context.drawImage(screen, Math.round(-x * scale), Math.round(-y * scale))
  return canvas
}

// 전체 보기로 맞춘 화면에서 부름
export async function captureThumbnail(): Promise<Blob | null> {
  const drawing = getDrawingRegion()
  if (!drawing) return null

  const { curView } = AcApDocManager.instance
  const width = Math.max(drawing.width, drawing.height * THUMBNAIL_RATIO) * THUMBNAIL_PADDING
  const height = width / THUMBNAIL_RATIO
  const x = drawing.x - (width - drawing.width) / 2
  const y = drawing.y - (height - drawing.height) / 2
  const region = { x, y, width, height }
  const screenScale = curView.renderer.internalRenderer.domElement.width / curView.width
  const oversampling = (width * screenScale) / THUMBNAIL_WIDTH
  const large =
    oversampling >= SCREEN_OVERSAMPLING.min && oversampling <= SCREEN_OVERSAMPLING.max
      ? cutScreen(region, screenScale)
      : drawRegion(region, THUMBNAIL_WIDTH * THUMBNAIL_OVERSAMPLING)

  const { canvas, context } = createCanvas(THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT)
  context.imageSmoothingQuality = 'high'
  context.drawImage(large, 0, 0, canvas.width, canvas.height)
  return toPng(canvas)
}
