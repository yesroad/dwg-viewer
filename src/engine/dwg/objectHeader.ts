import type { BitReader } from './bitReader'

export const OBJECT_TYPE = {
  TEXT: 1,
  BLOCK: 4,
  ENDBLK: 5,
  INSERT: 7,
  MINSERT: 8,
  ARC: 17,
  CIRCLE: 18,
  LINE: 19,
  DIMENSION_ORDINATE: 20,
  DIMENSION_LINEAR: 21,
  DIMENSION_ALIGNED: 22,
  DIMENSION_ANGULAR: 24,
  DIMENSION_RADIUS: 25,
  DIMENSION_DIAMETER: 26,
  POINT: 27,
  ELLIPSE: 35,
  SPLINE: 36,
  MTEXT: 44,
  BLOCK_HEADER: 49,
  OLE2FRAME: 74,
  LWPOLYLINE: 77,
} as const

// 도면마다 번호가 달라지는 확장 객체를 뺀, 그려지는 객체의 번호
const LAST_ENTITY_TYPE = 47
const OTHER_ENTITY_TYPES = new Set([74, 77, 78, 498])
const DICTIONARY_TYPE = 42

export function isEntityType(type: number, entityClasses: ReadonlySet<number>): boolean {
  if (type <= LAST_ENTITY_TYPE) return type > 0 && type !== DICTIONARY_TYPE
  return OTHER_ENTITY_TYPES.has(type) || entityClasses.has(type)
}

export function isDimensionType(type: number): boolean {
  return type >= OBJECT_TYPE.DIMENSION_ORDINATE && type <= OBJECT_TYPE.DIMENSION_DIAMETER
}

// 객체의 길이가 적힌 바이트의 수. 큰 객체는 길이를 4바이트로 적음
export function getSizeLength(bytes: Uint8Array, offset: number): number {
  return bytes[offset + 1] & 0x80 ? 4 : 2
}

// 길이와 검사값을 뺀 객체의 크기
export function getContentSize(bytes: Uint8Array, offset: number): number {
  const size = bytes[offset] | (bytes[offset + 1] << 8)
  if (getSizeLength(bytes, offset) === 2) return size
  return (size & 0x7fff) | ((bytes[offset + 2] | (bytes[offset + 3] << 8)) << 15)
}

export function readType(reader: BitReader, offset: number): number {
  reader.position = (offset + getSizeLength(reader.bytes, offset)) * 8
  return reader.bitShort()
}

// 객체의 맨 앞. 다른 객체를 가리키는 핸들은 따로 모아 뒤쪽(handleStart부터 end까지)에 적힘
export function readObjectStart(reader: BitReader, offset: number) {
  const type = readType(reader, offset)
  const start = (offset + getSizeLength(reader.bytes, offset)) * 8
  const handleStart = start + reader.uint32()
  const end = start + getContentSize(reader.bytes, offset) * 8
  const handle = reader.handle(0)
  // 다른 프로그램이 적어 둔 자료(xdata)
  for (let size = reader.bitShort(); size > 0; size = reader.bitShort()) {
    reader.handle(0)
    reader.position += size * 8
  }
  return { type, handle, handleStart, end }
}

export type EntityHeader = ReturnType<typeof readEntityHeader>

// 그려지는 객체가 함께 가지는 값. 읽고 나면 종류마다 다른 값이 시작하는 자리
export function readEntityHeader(reader: BitReader, offset: number) {
  const start = readObjectStart(reader, offset)
  const pictureSize = reader.bit() ? reader.uint32() : 0
  reader.position += pictureSize * 8
  return {
    ...start,
    ownerMode: reader.twoBits(),
    reactorCount: reader.bitLong(),
    // 끄면 앞뒤 객체가 바로 옆에 있다는 뜻
    hasLinks: reader.bit() === 0,
    colorIndex: reader.bitShort(),
    lineTypeScale: reader.bitDouble(),
    lineTypeFlag: reader.twoBits(),
    plotStyleFlag: reader.twoBits(),
    isInvisible: reader.bitShort() !== 0,
    lineWeight: reader.byte(),
  }
}

// 핸들 중 그려지는 객체가 함께 가지는 것. 읽고 나면 종류마다 다른 핸들이 시작하는 자리
export function readReferences(reader: BitReader, header: EntityHeader) {
  const { handle, hasLinks } = header
  reader.position = header.handleStart
  // 모형 공간과 종이 공간의 객체는 든 블록의 핸들을 적지 않음
  const owner = header.ownerMode === 0 ? reader.handle(handle) : 0
  skipHandles(reader, header.reactorCount, header.end)
  const dictionary = reader.handle(handle)
  if (hasLinks) reader.handle(handle) // 앞 객체
  const next = hasLinks ? reader.handle(handle) : 0
  const layer = reader.handle(handle)
  const lineType = header.lineTypeFlag === 3 ? reader.handle(handle) : 0
  if (header.plotStyleFlag === 3) reader.handle(handle)
  return { owner, dictionary, next, layer, lineType }
}

// 치수와 블록 참조가 가리키는 블록의 핸들
export function readBlockReference(reader: BitReader, offset: number): number | undefined {
  const type = readType(reader, offset)
  const isDimension = isDimensionType(type)
  if (!isDimension && type !== OBJECT_TYPE.INSERT && type !== OBJECT_TYPE.MINSERT) return undefined
  const header = readEntityHeader(reader, offset)
  readReferences(reader, header)
  if (isDimension) reader.handle(header.handle) // 치수 스타일
  return reader.handle(header.handle)
}

// 깨진 파일은 개수가 수십억으로 읽히기도 해서 객체의 끝에서 멈춤
export function skipHandles(reader: BitReader, count: number, end: number): void {
  for (let left = count; left > 0 && reader.position < end; left--) reader.handle(0)
}
