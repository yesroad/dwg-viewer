import { CRC_SIZE, writeObjectMap } from '@/engine/dwg/objectMap'

// 시험용 DWG(2000 형식). 실제 도면은 저장소에 넣지 않으므로 필요한 객체만 담은 파일을 그때그때 만듦

const HARD_POINTER = 5
const doubles = new DataView(new ArrayBuffer(8))

export class BitWriter {
  private readonly bits: number[] = []

  get length(): number {
    return this.bits.length
  }

  // 위 비트부터 적음
  add(value: number, count: number): this {
    for (let bit = count - 1; bit >= 0; bit--) this.bits.push((value >> bit) & 1)
    return this
  }

  byte(value: number): this {
    return this.add(value, 8)
  }

  uint16(value: number): this {
    return this.byte(value & 0xff).byte(value >> 8)
  }

  uint32(value: number): this {
    return this.uint16(value & 0xffff).uint16(value >>> 16)
  }

  double(value: number): this {
    doubles.setFloat64(0, value, true)
    for (let index = 0; index < 8; index++) this.byte(doubles.getUint8(index))
    return this
  }

  bitShort(value: number): this {
    return this.add(0, 2).uint16(value)
  }

  bitLong(value: number): this {
    return this.add(0, 2).uint32(value)
  }

  bitDouble(value: number): this {
    return this.add(0, 2).double(value)
  }

  point3d(x: number, y: number, z = 0): this {
    return this.bitDouble(x).bitDouble(y).bitDouble(z)
  }

  bytes(values: Uint8Array): this {
    for (const value of values) this.byte(value)
    return this
  }

  text(value: string | Uint8Array): this {
    const letters = typeof value === 'string' ? new TextEncoder().encode(value) : value
    return this.bitShort(letters.length).bytes(letters)
  }

  handle(value: number, kind = HARD_POINTER): this {
    const digits = value === 0 ? [] : value.toString(16).padStart(8, '0').match(/../g)!
    const bytes = digits.map((digit) => parseInt(digit, 16))
    this.add(kind, 4).add(bytes.length, 4)
    return this.bytes(Uint8Array.from(bytes))
  }

  append({ bits }: BitWriter): this {
    this.bits.push(...bits)
    return this
  }

  toBytes(): Uint8Array {
    const bytes = new Uint8Array(Math.ceil(this.bits.length / 8))
    this.bits.forEach((bit, index) => (bytes[index >> 3] |= bit << (7 - (index & 7))))
    return bytes
  }
}

type Write = (bits: BitWriter) => void
export type DwgObject = { handle: number; content: Uint8Array }

// 크기와 검사값의 자리까지 붙인 객체. data의 뒤에 references(다른 객체를 가리키는 핸들)가 옴
export function createObject(type: number, handle: number, data: Write, references: Write): DwgObject {
  const head = new BitWriter().bitShort(type)
  const body = new BitWriter().handle(handle, 0)
  data(body)
  const sizeLength = 32
  const bits = new BitWriter()
    .append(head)
    .uint32(head.length + sizeLength + body.length)
    .append(body)
  references(bits)
  const content = bits.toBytes()
  const sized = Uint8Array.from([content.length & 0xff, content.length >> 8, ...content])
  return { handle, content: Uint8Array.from([...sized, 0, 0]) }
}

type EntityOptions = {
  // 든 블록. 없으면 모형 공간
  owner?: number | 'paper'
  layer?: number
  // 다음 객체. 없으면 바로 뒤의 핸들로 이어짐
  next?: number
  dictionary?: number
  picture?: Uint8Array
  xdata?: Uint8Array
  // 기본값이 아닌 색, 선종류(0x17), 선 두께, 숨김과 반응자
  isStyled?: boolean
  data?: Write
  references?: Write
}

// 그려지는 객체
export function createEntity(type: number, handle: number, options: EntityOptions = {}): DwgObject {
  const { owner, layer = 0, next, dictionary = 0, picture, xdata, isStyled, data, references } = options
  return createObject(
    type,
    handle,
    (bits) => {
      if (xdata) bits.bitShort(xdata.length).handle(0x12).bytes(xdata)
      bits.bitShort(0).add(picture ? 1 : 0, 1)
      if (picture) bits.uint32(picture.length).bytes(picture)
      bits.add(owner === undefined ? 2 : owner === 'paper' ? 1 : 0, 2).bitLong(isStyled ? 1 : 0)
      bits.add(next === undefined ? 1 : 0, 1)
      if (isStyled) bits.bitShort(3).bitDouble(0.5).add(3, 2).add(3, 2).bitShort(1).byte(30)
      else bits.bitShort(256).bitDouble(1).add(0, 2).add(0, 2).bitShort(0).byte(29)
      data?.(bits)
    },
    (bits) => {
      if (typeof owner === 'number') bits.handle(owner, 4)
      if (isStyled) bits.handle(0x77, 4) // 반응자
      bits.handle(dictionary, 3)
      if (next !== undefined) bits.handle(0, 4).handle(next, 4)
      bits.handle(layer)
      if (isStyled) bits.handle(0x17).handle(0x18) // 선종류, 출력 스타일
      references?.(bits)
    },
  )
}

type BlockOptions = {
  name: string
  first: number
  last: number
  origin?: number
  // 첫 객체를 값 그대로가 아니라 블록의 핸들에서 떨어진 거리로 적음
  isRelative?: boolean
}

// 블록 하나를 이루는 세 객체. 핸들은 handle부터 차례로 블록, 이름, 끝
export function createBlock(
  handle: number,
  { name, first, last, origin = 0, isRelative = false }: BlockOptions,
): DwgObject[] {
  const header = createObject(
    49,
    handle,
    (bits) => {
      bits.bitShort(0).bitLong(0).text(name).add(1, 1).bitShort(0)
      bits.add(0, 5).add(0, 1) // 다른 파일을 가리키지 않는 블록
      bits.point3d(origin, 0).text('')
    },
    (bits) => {
      bits.handle(1, 4).handle(0, 3).handle(0)
      bits
        .handle(handle + 1, 3)
        .handle(isRelative ? first - handle : first, isRelative ? 0xa : 4)
        .handle(last, 4)
        .handle(handle + 2, 3)
    },
  )
  return [
    header,
    createEntity(4, handle + 1, { owner: handle, data: (bits) => bits.text(name) }),
    createEntity(5, handle + 2, { owner: handle }),
  ]
}

const CODE_PAGE_OFFSET = 0x13
const SECTION_COUNT = 5
const SECTION_LIST_OFFSET = 0x19
const SECTION_ROW_SIZE = 9
const SECTION_LIST_END = SECTION_LIST_OFFSET + SECTION_COUNT * SECTION_ROW_SIZE
const SENTINEL_SIZE = 16
const VARIABLE_START = SECTION_LIST_END + CRC_SIZE + SENTINEL_SIZE
const CLASS_START = VARIABLE_START + 8
const CLASS_SIZE = SENTINEL_SIZE + 4 + CRC_SIZE + SENTINEL_SIZE
// 핸들이 가장 작은 객체의 자리
export const OBJECT_START = CLASS_START + CLASS_SIZE

// 구역 다섯(머리 변수, 확장 객체 목록, 객체의 위치표, 빈자리, 견본)을 갖춘 파일
export function createDwg(objects: DwgObject[]): ArrayBuffer {
  const sorted = objects.toSorted((a, b) => a.handle - b.handle)
  let end = OBJECT_START
  const offsets = sorted.map(({ content }) => {
    end += content.length
    return end - content.length
  })
  const map = writeObjectMap({
    handles: Uint32Array.from(sorted, ({ handle }) => handle),
    offsets: Uint32Array.from(offsets),
  })
  const template = end + map.length

  const file = new Uint8Array(template + 4)
  file.set(new TextEncoder().encode('AC1015'))
  const view = new DataView(file.buffer)
  view.setUint16(CODE_PAGE_OFFSET, 40, true)
  view.setUint32(CODE_PAGE_OFFSET + 2, SECTION_COUNT, true)
  const sections = [
    [VARIABLE_START, CLASS_START - VARIABLE_START],
    [CLASS_START, CLASS_SIZE],
    [end, map.length],
    [0, 0],
    [template, 4],
  ]
  sections.forEach(([start, size], id) => {
    const row = SECTION_LIST_OFFSET + id * SECTION_ROW_SIZE
    view.setUint8(row, id)
    view.setUint32(row + 1, start, true)
    view.setUint32(row + 5, size, true)
  })
  sorted.forEach(({ content }, index) => file.set(content, offsets[index]))
  file.set(map, end)
  return file.buffer
}
