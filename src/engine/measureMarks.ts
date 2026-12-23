import type { Point } from '@/types/engine'
import type { LengthUnit, Measurement } from '@/types/measure'
import { describeMeasurement, describeSegments, getDistance } from '@/utils/measure'
import { BADGE_FONT_SIZE, drawBadge, getBadgeCorners, getBadgeSize } from './badge'
import { readMeasurement, readShownShape } from './measure'
import { LINE_COLOR } from './measureRecord'
import { fillPath, getArrowSize, strokePath, strokeSegments, type Painter } from './painter'

type Label = {
  text: string
  fontSize: number
  center: Point
  // 값이 가리키는 자리
  target: Point
}

const AREA_ALPHA = 0.12
// 구간에 맞춰 줄인 글자를 읽을 수 있는 가장 작은 크기. 더 작아지는 구간은 적지 않는 기준
const SEGMENT_FONT_SIZE_MIN = 5
// 경로의 끝과 합계 사이
const TOTAL_GAP = 4

function getCenter(spots: Point[]): Point {
  return {
    x: spots.reduce((sum, { x }) => sum + x, 0) / spots.length,
    y: spots.reduce((sum, { y }) => sum + y, 0) / spots.length,
  }
}

// 선이 글 상자의 가운데를 지날 때 글 상자에 덮이는 길이. 글은 늘 가로로 적어 선이 기운 만큼 달라짐
function getCoveredLength(text: string, line: Point[]): number {
  const { width, height } = getBadgeSize(text, BADGE_FONT_SIZE)
  const { length, deltaX, deltaY } = getDistance(line)
  return Math.min((width * length) / Math.abs(deltaX), (height * length) / Math.abs(deltaY))
}

function getSegmentLabel(line: Point[], text: string, scale: number): Label {
  const length = getDistance(line).length / scale
  const room = length - getArrowSize(length) * 2
  const center = getCenter(line)
  return { text, fontSize: BADGE_FONT_SIZE * Math.min(1, room / getCoveredLength(text, line)), center, target: center }
}

// 마지막 구간이 가던 쪽으로 경로의 끝 바로 바깥
function getTotalLabel(line: Point[], text: string, scale: number): Label {
  const { length, deltaX, deltaY } = getDistance(line)
  const [, end] = line
  const ratio = ((getCoveredLength(text, line) / 2 + TOTAL_GAP) * scale) / length
  return {
    text,
    fontSize: BADGE_FONT_SIZE,
    center: { x: end.x + deltaX * ratio, y: end.y + deltaY * ratio },
    target: end,
  }
}

// 화면에서는 측정값이 도면 위에 따로 떠 있지만 그림에는 없어, 선 옆에 적는 값. spots는 점이 놓인 픽셀, scale은 화면의 1px이 차지하는 픽셀
function getLabels(spots: Point[], measured: Measurement, unit: LengthUnit, scale: number): Label[] {
  const text = describeMeasurement(measured, unit)
  if (!text) return []
  if (measured.kind !== 'path' || spots.length === 2) {
    const center = getCenter(spots)
    return [{ text, fontSize: BADGE_FONT_SIZE, center, target: center }]
  }
  const segments = describeSegments(measured, unit).map((length, i) =>
    getSegmentLabel([spots[i], spots[i + 1]], length, scale),
  )
  return [
    ...segments.filter(({ fontSize }) => fontSize >= SEGMENT_FONT_SIZE_MIN),
    getTotalLabel(spots.slice(-2), text, scale),
  ]
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

// 숫자가 잘리면 다른 값으로 읽히기 때문. 가리키는 자리가 그림 안이면 글 상자를 안으로 당기고, 밖이면 빼는 방식
function drawLabel({ context, scale }: Painter, { text, fontSize, center, target }: Label) {
  const { width, height } = context.canvas
  if (target.x < 0 || target.y < 0 || target.x > width || target.y > height) return
  const size = getBadgeSize(text, fontSize)
  const halfX = (size.width / 2) * scale
  const halfY = (size.height / 2) * scale
  const kept = { x: clamp(center.x, halfX, width - halfX), y: clamp(center.y, halfY, height - halfY) }
  drawBadge(context, scale, kept, text, LINE_COLOR, fontSize)
}

// 측정선과 거기 적는 값이 화면에서 차지하는 자리의 점들
export function getMeasurementSpots(toScreen: (point: Point) => Point, unit: LengthUnit, growth: number): Point[] {
  const shape = readShownShape()
  const measured = readMeasurement()
  if (!shape || !measured) return []
  const spots = shape.points.map(toScreen)
  const labels = getLabels(spots, measured, unit, growth)
  return [...spots, ...labels.flatMap(({ text, fontSize, center }) => getBadgeCorners(center, text, fontSize, growth))]
}

export function drawMeasurement(painter: Painter, unit: LengthUnit): void {
  // 배치에서는 그릴 자리와 값을 셀 좌표가 다르기 때문
  const shape = readShownShape()
  const measured = readMeasurement()
  if (!shape || !measured) return
  const { kind, points } = shape
  if (kind === 'area') {
    fillPath(painter, points, LINE_COLOR, AREA_ALPHA)
    strokePath(painter, points, LINE_COLOR, true)
  } else {
    strokeSegments(painter, points, LINE_COLOR)
  }
  for (const label of getLabels(points.map(painter.toImage), measured, unit, painter.scale)) drawLabel(painter, label)
}
