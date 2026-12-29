import type { BitReader } from './bitReader'

// 자료의 앞에 적힌 네 모서리의 점. 왼쪽 위부터 시계 방향으로 하나에 24바이트
const LEFT_UP_OFFSET = 2
const RIGHT_DOWN_OFFSET = 50
const CORNERS_END = 98

function readCorner(data: DataView, offset: number) {
  return {
    x: data.getFloat64(offset, true),
    y: data.getFloat64(offset + 8, true),
    z: data.getFloat64(offset + 16, true),
  }
}

// 도면에 넣은 그림이나 표(OLE 개체). 모서리를 알 수 없는 것은 파서가 다른 값에서 찾음
export function readOleFrame(reader: BitReader) {
  const oleObjectType = reader.bitShort()
  const tileModeDescriptor = reader.bitShort()
  const dataSize = reader.bitLong()
  if (dataSize < CORNERS_END || !reader.canHold(dataSize, 8)) return undefined
  const oleData = reader.byteArray(dataSize)
  const view = new DataView(oleData.buffer)
  const leftUpPoint = readCorner(view, LEFT_UP_OFFSET)
  const rightDownPoint = readCorner(view, RIGHT_DOWN_OFFSET)
  const values = [...Object.values(leftUpPoint), ...Object.values(rightDownPoint)]
  if (!values.every(Number.isFinite)) return undefined
  return {
    type: 'OLE2FRAME',
    oleVersion: 2,
    oleClient: 'OLE',
    dataSize,
    leftUpPoint,
    rightDownPoint,
    lockAspect: reader.byte(),
    oleObjectType,
    tileModeDescriptor,
    oleData,
  }
}
