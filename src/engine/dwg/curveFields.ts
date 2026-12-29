import type { BitReader, Point2d } from './bitReader'

type Vertex = Point2d & { id: number; bulge: number; startWidth?: number; endWidth?: number }

// 파서가 만드는 것과 같은 이름의 값. 키를 적은 순서가 곧 파일에서 읽는 순서

export function readLine(reader: BitReader) {
  const isFlat = reader.bit() === 1
  const startX = reader.double()
  const endX = reader.doubleFrom(startX)
  const startY = reader.double()
  const endY = reader.doubleFrom(startY)
  const startZ = isFlat ? 0 : reader.double()
  const endZ = isFlat ? 0 : reader.doubleFrom(startZ)
  reader.thickness()
  return {
    type: 'LINE',
    startPoint: { x: startX, y: startY, z: startZ },
    endPoint: { x: endX, y: endY, z: endZ },
    extrusionDirection: reader.extrusion(),
  }
}

export function readPoint(reader: BitReader) {
  const position = reader.point3d()
  reader.thickness()
  return { type: 'POINT', position, extrusionDirection: reader.extrusion(), angle: reader.bitDouble() }
}

export function readCircle(reader: BitReader) {
  const center = reader.point3d()
  const radius = reader.bitDouble()
  reader.thickness()
  return { type: 'CIRCLE', center, radius, extrusionDirection: reader.extrusion() }
}

export function readArc(reader: BitReader) {
  return { ...readCircle(reader), type: 'ARC', startAngle: reader.bitDouble(), endAngle: reader.bitDouble() }
}

export function readEllipse(reader: BitReader) {
  return {
    type: 'ELLIPSE',
    center: reader.point3d(),
    majorAxisEndPoint: reader.point3d(),
    extrusionDirection: reader.point3d(),
    axisRatio: reader.bitDouble(),
    startAngle: reader.bitDouble(),
    endAngle: reader.bitDouble(),
  }
}

export function readPolyline(reader: BitReader) {
  const flag = reader.bitShort()
  const constantWidth = flag & 4 ? reader.bitDouble() : 0
  const elevation = flag & 8 ? reader.bitDouble() : 0
  const thickness = flag & 2 ? reader.bitDouble() : 0
  const extrusionDirection = flag & 1 ? reader.point3d() : { x: 0, y: 0, z: 0 }
  const numberOfVertices = reader.bitLong()
  const bulgeCount = flag & 16 ? reader.bitLong() : 0
  const widthCount = flag & 32 ? reader.bitLong() : 0
  if (!reader.canHold(numberOfVertices, 4) || bulgeCount > numberOfVertices || widthCount > numberOfVertices) {
    return undefined
  }
  const vertices: Vertex[] = []
  for (let id = 0; id < numberOfVertices; id++) {
    const point = id === 0 ? { x: reader.double(), y: reader.double() } : reader.point2dFrom(vertices[id - 1])
    vertices.push({ id, x: point.x, y: point.y, bulge: 0 })
  }
  for (const vertex of vertices.slice(0, bulgeCount)) vertex.bulge = reader.bitDouble()
  for (const vertex of vertices.slice(0, widthCount)) {
    vertex.startWidth = reader.bitDouble()
    vertex.endWidth = reader.bitDouble()
  }
  return {
    type: 'LWPOLYLINE',
    flag,
    constantWidth,
    elevation,
    thickness,
    extrusionDirection,
    numberOfVertices,
    vertices,
  }
}

// 스플라인을 적는 두 방법
const CONTROL_POINTS = 1
const FIT_POINTS = 2

function readControlPoints(reader: BitReader) {
  reader.position += 3 // 유리식, 닫힘, 주기. 파서가 쓰지 않는 값
  const knotTolerance = reader.bitDouble()
  const controlTolerance = reader.bitDouble()
  const numberOfKnots = reader.bitLong()
  const numberOfControlPoints = reader.bitLong()
  const isWeighted = reader.bit() === 1
  if (!reader.canHold(numberOfKnots, 2) || !reader.canHold(numberOfControlPoints, 6)) return undefined
  const knots = Array.from({ length: numberOfKnots }, () => reader.bitDouble())
  const points = Array.from({ length: numberOfControlPoints }, () => ({
    point: reader.point3d(),
    weight: isWeighted ? reader.bitDouble() : 1,
  }))
  return {
    flag: 8,
    numberOfKnots,
    numberOfControlPoints,
    knotTolerance,
    controlTolerance,
    knots,
    weights: isWeighted ? points.map(({ weight }) => weight) : undefined,
    controlPoints: points.map(({ point }) => point),
  }
}

function readFitPoints(reader: BitReader) {
  const fitTolerance = reader.bitDouble()
  const startTangent = reader.point3d()
  const endTangent = reader.point3d()
  const numberOfFitPoints = reader.bitLong()
  if (!reader.canHold(numberOfFitPoints, 6)) return undefined
  return {
    flag: 9,
    fitTolerance,
    startTangent,
    endTangent,
    numberOfFitPoints,
    fitPoints: Array.from({ length: numberOfFitPoints }, () => reader.point3d()),
  }
}

export function readSpline(reader: BitReader) {
  const kind = reader.bitLong()
  const degree = reader.bitLong()
  if (kind !== CONTROL_POINTS && kind !== FIT_POINTS) return undefined
  const fields = kind === FIT_POINTS ? readFitPoints(reader) : readControlPoints(reader)
  // 적는 방법에 따라 없는 값. 파서가 채우는 기본값
  const defaults = {
    type: 'SPLINE',
    degree,
    numberOfKnots: 0,
    numberOfControlPoints: 0,
    numberOfFitPoints: 0,
    knotTolerance: 1e-7,
    controlTolerance: 1e-7,
    fitTolerance: 0,
    startTangent: { x: 0, y: 0, z: 0 },
    endTangent: { x: 0, y: 0, z: 0 },
    knots: [],
    weights: undefined,
    controlPoints: [],
    fitPoints: [],
  }
  return fields && { ...defaults, ...fields }
}
