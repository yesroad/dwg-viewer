import { BitReader } from './bitReader'
import { CRC_SIZE, type ObjectMap, readObjectMap, writeObjectMap } from './objectMap'
import { getContentSize, getSizeLength } from './objectHeader'

const VERSION = 'AC1015'
const CODE_PAGE_OFFSET = 0x13
// 구역 목록. 한 줄은 번호 1바이트, 시작 자리 4바이트, 크기 4바이트
const SECTION_COUNT_OFFSET = 0x15
const SECTION_LIST_OFFSET = 0x19
const SECTION_ROW_SIZE = 9
const MAX_SECTION_COUNT = 6
const SECTION = { CLASSES: 1, OBJECT_MAP: 2, FREE_SPACE: 3, TEMPLATE: 4 } as const
// 객체의 뒤에 있어도 되는 구역. 객체를 옮겨 적은 뒤에 자리를 다시 정함
const MOVED_SECTIONS: ReadonlySet<number> = new Set([SECTION.OBJECT_MAP, SECTION.FREE_SPACE, SECTION.TEMPLATE])
// 확장 객체 목록의 앞에 붙은 표식 16바이트와 크기 4바이트
const CLASS_SIZE_OFFSET = 16
const CLASS_LIST_OFFSET = 20
const ENTITY_CLASS = 0x1f2
// 비트 단위의 자리가 32비트 정수를 넘지 않는 크기
const MAX_FILE_SIZE = 2 ** 28

type Section = { id: number; row: number; start: number; size: number }

// 객체의 번호는 핸들이 작은 것부터 센 순서이고, handles와 offsets에서의 자리
export type FileLayout = ObjectMap & {
  bytes: Uint8Array
  codePage: number
  sections: Section[]
  entityClasses: ReadonlySet<number>
}

function readSections(bytes: Uint8Array): Section[] {
  const reader = new BitReader(bytes)
  reader.position = SECTION_COUNT_OFFSET * 8
  const count = Math.min(reader.uint32(), MAX_SECTION_COUNT)
  return Array.from({ length: count }, (_, index) => ({
    row: SECTION_LIST_OFFSET + index * SECTION_ROW_SIZE,
    id: reader.byte(),
    start: reader.uint32(),
    size: reader.uint32(),
  }))
}

// 도면마다 번호가 달라지는 확장 객체의 목록에서 그려지는 객체의 번호
function readEntityClasses(bytes: Uint8Array, start: number): Set<number> {
  const reader = new BitReader(bytes)
  reader.position = (start + CLASS_SIZE_OFFSET) * 8
  const size = reader.uint32()
  const end = Math.min(start + CLASS_LIST_OFFSET + size, bytes.length) * 8
  const classes = new Set<number>()
  // 마지막 바이트의 남은 비트는 채움
  while (end - reader.position >= 8) {
    const type = reader.bitShort()
    reader.bitShort()
    for (let count = 0; count < 3; count++) reader.text() // 프로그램, 클래스, DXF의 이름
    reader.bit()
    if (reader.bitShort() === ENTITY_CLASS) classes.add(type)
  }
  return classes
}

// 객체 하나가 파일에서 차지하는 크기
function getObjectSize(bytes: Uint8Array, offset: number): number {
  return getSizeLength(bytes, offset) + getContentSize(bytes, offset) + CRC_SIZE
}

function getFirstOffset(offsets: Uint32Array): number {
  return offsets.reduce((first, offset) => Math.min(first, offset))
}

// 객체를 핸들로 찾고, 객체보다 앞에 있는 구역을 그대로 옮겨 적을 수 있는 배치인지
function isExpectedLayout({ bytes, handles, offsets, sections }: FileLayout): boolean {
  if (handles.length === 0) return false
  const firstOffset = getFirstOffset(offsets)
  return (
    handles.every((handle, index) => index === 0 || handle > handles[index - 1]) &&
    offsets.every((offset) => offset + getObjectSize(bytes, offset) <= bytes.length) &&
    sections.every(({ id, start, size }) => MOVED_SECTIONS.has(id) || start + size <= firstOffset)
  )
}

// 파일 전체를 훑지 않고 객체의 자리만 읽음. 2000 형식이 아니거나 깨지거나 잘린 파일은 undefined
export function readFileLayout(bytes: Uint8Array): FileLayout | undefined {
  const version = String.fromCharCode(...bytes.subarray(0, VERSION.length))
  if (version !== VERSION || bytes.length > MAX_FILE_SIZE) return undefined
  const sections = readSections(bytes)
  const classes = sections.find(({ id }) => id === SECTION.CLASSES)
  const mapSection = sections.find(({ id }) => id === SECTION.OBJECT_MAP)
  if (!classes || !mapSection || sections.some(({ start, size }) => start + size > bytes.length)) return undefined
  const objectMap = readObjectMap(bytes, mapSection.start, mapSection.size)
  if (!objectMap) return undefined
  const layout = {
    ...objectMap,
    bytes,
    codePage: bytes[CODE_PAGE_OFFSET] | (bytes[CODE_PAGE_OFFSET + 1] << 8),
    sections,
    entityClasses: readEntityClasses(bytes, classes.start),
  }
  return isExpectedLayout(layout) ? layout : undefined
}

// 고른 객체만 담은 같은 형식의 파일. edit는 옮겨 적은 객체를 고칠 때 씀
export function writeFile(
  layout: FileLayout,
  picked: Uint32Array,
  edit: (content: Uint8Array, index: number) => void,
): ArrayBuffer {
  const { bytes, sections } = layout
  const headSize = getFirstOffset(layout.offsets)
  const handles = picked.map((index) => layout.handles[index])
  const offsets = new Uint32Array(picked.length)
  let mapStart = headSize
  picked.forEach((index, order) => {
    const offset = layout.offsets[index]
    offsets[order] = mapStart
    mapStart += getObjectSize(bytes, offset)
  })
  const map = writeObjectMap({ handles, offsets })
  const template = sections.find(({ id }) => id === SECTION.TEMPLATE)
  const templateStart = mapStart + map.length
  const file = new Uint8Array(templateStart + (template?.size ?? 0))
  file.set(bytes.subarray(0, headSize))
  picked.forEach((index, order) => {
    const start = offsets[order]
    const end = offsets[order + 1] ?? mapStart
    const content = file.subarray(start, end)
    content.set(bytes.subarray(layout.offsets[index], layout.offsets[index] + end - start))
    edit(content, index)
  })
  file.set(map, mapStart)
  if (template) file.set(bytes.subarray(template.start, template.start + template.size), templateStart)

  const view = new DataView(file.buffer)
  const move = (section: Section, start: number, size: number) => {
    view.setUint32(section.row + 1, start, true)
    view.setUint32(section.row + 5, size, true)
  }
  for (const section of sections) {
    if (section.id === SECTION.OBJECT_MAP) move(section, mapStart, map.length)
    if (section.id === SECTION.FREE_SPACE) move(section, 0, 0)
    if (section.id === SECTION.TEMPLATE) move(section, templateStart, section.size)
  }
  return file.buffer
}
