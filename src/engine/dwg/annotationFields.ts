import type { BitReader } from './bitReader'

export type ToText = (bytes: Uint8Array) => string

// 파서가 만드는 것과 같은 이름의 값. 키를 적은 순서가 곧 파일에서 읽는 순서

export function readText(reader: BitReader, toText: ToText) {
  // 비트마다 하나씩, 파일에 적지 않고 기본값을 쓰는 값
  const omitted = reader.byte()
  const elevation = omitted & 1 ? 0 : reader.double()
  const startPoint = { x: reader.double(), y: reader.double() }
  return {
    type: 'TEXT',
    elevation,
    startPoint,
    endPoint: omitted & 2 ? { x: 0, y: 0 } : reader.point2dFrom(startPoint),
    extrusionDirection: reader.extrusion(),
    thickness: reader.thickness(),
    obliqueAngle: omitted & 4 ? 0 : reader.double(),
    rotation: omitted & 8 ? 0 : reader.double(),
    textHeight: reader.double(),
    xScale: omitted & 16 ? 1 : reader.double(),
    text: toText(reader.text()),
    generationFlag: omitted & 32 ? 0 : reader.bitShort(),
    halign: omitted & 64 ? 0 : reader.bitShort(),
    valign: omitted & 128 ? 0 : reader.bitShort(),
  }
}

export function readMText(reader: BitReader, toText: ToText) {
  const fields = {
    type: 'MTEXT',
    insertionPoint: reader.point3d(),
    extrusionDirection: reader.point3d(),
    direction: reader.point3d(),
    rectWidth: reader.bitDouble(),
    textHeight: reader.bitDouble(),
    attachmentPoint: reader.bitShort(),
    drawingDirection: reader.bitShort(),
    extentsHeight: reader.bitDouble(),
    extentsWidth: reader.bitDouble(),
    text: toText(reader.text()),
    lineSpacingStyle: reader.bitShort(),
    lineSpacing: reader.bitDouble(),
  }
  reader.bit()
  // 이 형식에는 없어 파서가 0으로 채우는 값
  return {
    ...fields,
    rectHeight: 0,
    rotation: 0,
    backgroundFill: 0,
    fillBoxScale: 0,
    backgroundFillTransparency: 0,
    columnType: 0,
    columnFlowReversed: 0,
    columnAutoHeight: 0,
    columnWidth: 0,
    columnGutter: 0,
    columnHeightCount: 0,
    columnHeights: [],
  }
}

function readScale(reader: BitReader) {
  const kind = reader.twoBits()
  if (kind === 3) return { xScale: 1, yScale: 1, zScale: 1 }
  const xScale = kind === 1 ? 1 : reader.double()
  if (kind === 2) return { xScale, yScale: xScale, zScale: xScale }
  return { xScale, yScale: reader.doubleFrom(xScale), zScale: reader.doubleFrom(xScale) }
}

export function readInsert(reader: BitReader) {
  const fields = {
    type: 'INSERT',
    insertionPoint: reader.point3d(),
    ...readScale(reader),
    rotation: reader.bitDouble(),
    extrusionDirection: reader.point3d(),
  }
  // 속성은 다른 객체에 나뉘어 있어 파서가 모음
  const hasAttributes = reader.bit() === 1
  if (hasAttributes) return undefined
  return { ...fields, columnCount: 1, rowCount: 1, columnSpacing: 0, rowSpacing: 0, attribs: [] }
}

function readDimension(reader: BitReader, toText: ToText, kind: number) {
  const extrusionDirection = reader.point3d()
  const textPoint = { x: reader.double(), y: reader.double() }
  reader.bitDouble() // 높이
  // 문자를 옮겼는지와 치수마다 딸린 블록이 있는지가 뒤집혀 적힌 값
  const state = reader.byte()
  const text = toText(reader.text())
  const textRotation = reader.bitDouble()
  reader.bitDouble() // 가로 방향
  reader.point3d() // 블록의 배율
  const ocsRotation = reader.bitDouble()
  reader.bitShort() // 문자를 붙이는 자리
  reader.bitShort() // 줄 간격 방식
  const lineSpacing = reader.bitDouble()
  return {
    type: 'DIMENSION',
    version: 0,
    extrusionDirection,
    textPoint,
    dimensionType: (state & 1 ? 0 : 128) | (state & 2 ? 32 : 0) | kind,
    text,
    textRotation,
    ocsRotation,
    // 파서가 줄 간격 방식의 자리에도 줄 간격을 넣음
    textLineSpacingStyle: lineSpacing,
    textLineSpacingFactor: lineSpacing || 1,
    measurement: reader.bitDouble(),
    insertionPoint: { x: reader.double(), y: reader.double() },
  }
}

export function readLinearDimension(reader: BitReader, toText: ToText) {
  return {
    ...readDimension(reader, toText, 0),
    subclassMarker: 'AcDbRotatedDimension',
    subDefinitionPoint1: reader.point3d(),
    subDefinitionPoint2: reader.point3d(),
    definitionPoint: reader.point3d(),
    obliqueAngle: reader.bitDouble(),
    rotationAngle: reader.bitDouble(),
  }
}

export function readAlignedDimension(reader: BitReader, toText: ToText) {
  return {
    ...readDimension(reader, toText, 1),
    subclassMarker: 'AcDbAlignedDimension',
    subDefinitionPoint1: reader.point3d(),
    subDefinitionPoint2: reader.point3d(),
    definitionPoint: reader.point3d(),
    obliqueAngle: reader.bitDouble(),
    rotationAngle: 0,
  }
}

export function readAngularDimension(reader: BitReader, toText: ToText) {
  const { insertionPoint: _, ...fields } = readDimension(reader, toText, 2)
  const arcPoint = { x: reader.double(), y: reader.double(), z: 0 }
  const subDefinitionPoint1 = reader.point3d()
  reader.point3d() // 첫째 선의 끝
  return {
    ...fields,
    subclassMarker: 'AcDb2LineAngularDimension',
    // 파서가 이 종류만 정의점의 자리에도 호의 점을 넣음
    definitionPoint: arcPoint,
    arcPoint,
    subDefinitionPoint1,
    subDefinitionPoint2: reader.point3d(),
    centerPoint: reader.point3d(),
  }
}

export function readRadiusDimension(reader: BitReader, toText: ToText) {
  const { insertionPoint: _, ...fields } = readDimension(reader, toText, 4)
  return {
    ...fields,
    subclassMarker: 'AcDbRadialDimension',
    definitionPoint: reader.point3d(),
    centerPoint: reader.point3d(),
    leaderLength: reader.bitDouble(),
  }
}

export function readDiameterDimension(reader: BitReader, toText: ToText) {
  const { insertionPoint: _, ...fields } = readDimension(reader, toText, 3)
  return {
    ...fields,
    subclassMarker: 'AcDbDiametricDimension',
    centerPoint: reader.point3d(),
    definitionPoint: reader.point3d(),
    leaderLength: reader.bitDouble(),
  }
}
