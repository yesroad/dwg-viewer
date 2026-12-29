export type Point2d = { x: number; y: number }
export type Point3d = Point2d & { z: number }

const doubles = new Float64Array(1)
const doubleBytes = new Uint8Array(doubles.buffer)

// DWG는 값을 바이트가 아니라 비트 단위로 이어 붙임. 자주 나오는 값(0, 1, 256)은 앞의 두 비트만 적는 줄임 표기.
// 함수 이름의 뒷말은 DWG 형식 문서의 표기(BS, BL, BD, DD)와 같은 뜻
export class BitReader {
  readonly bytes: Uint8Array
  position = 0

  constructor(bytes: Uint8Array) {
    this.bytes = bytes
  }

  bit(): number {
    const { position } = this
    this.position = position + 1
    return (this.bytes[position >> 3] >> (7 - (position & 7))) & 1
  }

  twoBits(): number {
    return (this.bit() << 1) | this.bit()
  }

  byte(): number {
    const index = this.position >> 3
    const shift = this.position & 7
    this.position += 8
    if (shift === 0) return this.bytes[index]
    return ((this.bytes[index] << shift) | (this.bytes[index + 1] >> (8 - shift))) & 0xff
  }

  uint16(): number {
    return this.byte() | (this.byte() << 8)
  }

  uint32(): number {
    return (this.uint16() | (this.uint16() << 16)) >>> 0
  }

  double(): number {
    for (let index = 0; index < 8; index++) doubleBytes[index] = this.byte()
    return doubles[0]
  }

  bitShort(): number {
    switch (this.twoBits()) {
      case 0:
        return this.uint16()
      case 1:
        return this.byte()
      case 2:
        return 0
      default:
        return 256
    }
  }

  bitLong(): number {
    switch (this.twoBits()) {
      case 0:
        return this.uint32()
      case 1:
        return this.byte()
      default:
        return 0
    }
  }

  bitDouble(): number {
    switch (this.twoBits()) {
      case 0:
        return this.double()
      case 1:
        return 1
      default:
        return 0
    }
  }

  // 앞의 값과 다른 바이트만 적은 실수
  doubleFrom(base: number): number {
    const kind = this.twoBits()
    if (kind === 0) return base
    if (kind === 3) return this.double()
    doubles[0] = base
    if (kind === 2) {
      doubleBytes[4] = this.byte()
      doubleBytes[5] = this.byte()
    }
    for (let index = 0; index < 4; index++) doubleBytes[index] = this.byte()
    return doubles[0]
  }

  point2dFrom({ x, y }: Point2d): Point2d {
    return { x: this.doubleFrom(x), y: this.doubleFrom(y) }
  }

  point3d(): Point3d {
    return { x: this.bitDouble(), y: this.bitDouble(), z: this.bitDouble() }
  }

  thickness(): number {
    return this.bit() ? 0 : this.bitDouble()
  }

  extrusion(): Point3d {
    return this.bit() ? { x: 0, y: 0, z: 1 } : this.point3d()
  }

  byteArray(length: number): Uint8Array {
    const array = new Uint8Array(length)
    for (let index = 0; index < length; index++) array[index] = this.byte()
    return array
  }

  // 길이 뒤에 이어지는 바이트. 문자표와 끝맺음(0)은 부르는 쪽에서 처리
  text(): Uint8Array {
    return this.byteArray(this.bitShort())
  }

  // 깨진 파일에서 개수가 수십억으로 읽히는 것을 막음. bits는 하나를 적는 데 드는 가장 적은 비트
  canHold(count: number, bits: number): boolean {
    return count * bits <= this.bytes.length * 8 - this.position
  }

  // 핸들은 앞 바이트의 위 4비트가 종류, 아래 4비트가 값의 바이트 수.
  // 종류가 6, 8, 10, 12이면 own에서 떨어진 만큼만 적은 것
  handle(own: number): number {
    const head = this.byte()
    let value = 0
    for (let left = head & 15; left > 0; left--) value = value * 256 + this.byte()
    switch (head >> 4) {
      case 6:
        return own + 1
      case 8:
        return own - 1
      case 10:
        return own + value
      case 12:
        return own - value
      default:
        return value
    }
  }
}
