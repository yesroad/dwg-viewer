import { expect, test } from 'vitest'
import {
  type BitWriter,
  createBlock,
  createDwg,
  createEntity,
  createObject,
  type DwgObject,
  OBJECT_START,
} from '@/test/dwg'
import { runInSlices } from '@/utils/runInSlices'
import { BitReader } from './bitReader'
import { readBlockChains } from './blockChain'
import { readFileLayout } from './fileLayout'
import type { Model } from './model'
import { splitDrawing } from './splitDrawing'

const MODEL = 0x1f
const WALL = 0x10
const POINTS = 0x11
const TYPE = {
  TEXT: 1,
  ATTRIBUTE: 2,
  SEQUENCE_END: 6,
  INSERT: 7,
  LINE: 19,
  DIMENSION: 21,
  POINT: 27,
  DICTIONARY: 42,
  MTEXT: 44,
  LAYER: 51,
  HATCH: 78,
}

type Options = Parameters<typeof createEntity>[2]

const fullDouble = (bits: BitWriter, value: number) => bits.add(3, 2).double(value)

const createLine = (handle: number, [x1, y1, x2, y2]: number[], options: Options = {}) =>
  createEntity(TYPE.LINE, handle, {
    layer: WALL,
    ...options,
    data: (bits) => {
      fullDouble(bits.add(1, 1).double(x1), x2)
      fullDouble(bits.double(y1), y2).add(3, 2)
    },
  })

const createText = (handle: number, text: string | Uint8Array, options: Options = {}) =>
  createEntity(TYPE.TEXT, handle, {
    ...options,
    data: (bits) => bits.byte(0xff).double(10).double(20).add(3, 2).double(250).text(text),
    references: (bits) => bits.handle(0x15),
  })

const createMText = (handle: number, text: string, options: Options = {}) =>
  createEntity(TYPE.MTEXT, handle, {
    ...options,
    data: (bits) =>
      bits
        .point3d(1, 2)
        .point3d(0, 0, 1)
        .point3d(1, 0)
        .bitDouble(0)
        .bitDouble(250)
        .bitShort(5)
        .bitShort(1)
        .bitDouble(250)
        .bitDouble(900)
        .text(text)
        .bitShort(1)
        .bitDouble(1)
        .add(0, 1),
    references: (bits) => bits.handle(0x15),
  })

const createInsert = (handle: number, block: number, { hasAttributes = false, ...options } = {} as InsertOptions) =>
  createEntity(TYPE.INSERT, handle, {
    ...options,
    data: (bits) =>
      bits
        .point3d(100, 200)
        .add(3, 2)
        .bitDouble(0)
        .point3d(0, 0, 1)
        .add(hasAttributes ? 1 : 0, 1),
    references: (bits) => {
      bits.handle(block)
      if (hasAttributes)
        bits
          .handle(handle + 1, 4)
          .handle(handle + 1, 4)
          .handle(handle + 2, 3)
    },
  })
type InsertOptions = Options & { hasAttributes?: boolean }

const createDimension = (handle: number, block: number, text = '', options: Options = {}) =>
  createEntity(TYPE.DIMENSION, handle, {
    ...options,
    data: (bits) =>
      bits
        .point3d(0, 0, 1)
        .double(5)
        .double(6)
        .bitDouble(0)
        .byte(0)
        .text(text)
        .bitDouble(0)
        .bitDouble(0)
        .point3d(1, 1, 1)
        .bitDouble(0)
        .bitShort(5)
        .bitShort(1)
        .bitDouble(1)
        .bitDouble(1200)
        .double(0)
        .double(0)
        .point3d(0, 0)
        .point3d(1200, 0)
        .point3d(1200, 300)
        .bitDouble(0)
        .bitDouble(0),
    references: (bits) => bits.handle(0x16).handle(block),
  })

const createPoint = (handle: number, options: Options = {}) =>
  createEntity(TYPE.POINT, handle, {
    layer: POINTS,
    ...options,
    data: (bits) => bits.point3d(7, 8).add(3, 2).bitDouble(0),
  })

const toEntries = (names: Record<string, string>) => ({
  entries: Object.entries(names).map(([handle, name]) => ({ handle, name })),
})

// 파서가 읽은 표. 이름만 씀
const createTables = (blocks: Record<string, string>) => {
  return {
    BLOCK_RECORD: toEntries({ '1F': '*Model_Space', ...blocks }),
    LAYER: toEntries({ '10': '벽체', '11': 'Defpoints' }),
    LTYPE: toEntries({ '17': '중심선' }),
    STYLE: toEntries({ '15': '굴림' }),
    DIMSTYLE: toEntries({ '16': '축척100' }),
  } as unknown as Model['tables']
}

// 파서에 넘길 파일에 담긴 객체
async function listRest(rest: ArrayBuffer) {
  const layout = readFileLayout(new Uint8Array(rest))!
  const reader = new BitReader(layout.bytes)
  const { firstPositions } = await runInSlices(readBlockChains(reader, layout))
  const firstHandles = Array.from(firstPositions, ([index, position]) => {
    reader.position = position
    return reader.handle(layout.handles[index])
  })
  // 빠진 객체가 있는 순서를 파서가 따라가지 않게 지운 것
  expect(new Set(firstHandles)).toEqual(new Set([0]))
  return [...layout.handles]
}

async function split(objects: DwgObject[], blocks: Record<string, string> = {}) {
  const file = createDwg(objects)
  const drawing = await runInSlices(splitDrawing(file))
  if (!drawing) throw new Error('나누지 못한 도면')
  const packed = await runInSlices(drawing.pack(createTables(blocks), (_, layer) => layer === 'Defpoints'))
  const readBlock = (handle: string) => {
    const { start, end } = packed.getRange(handle)!
    return Array.from({ length: end - start }, (_, index) =>
      packed.isPacked(start + index) ? packed.read(start + index, handle) : packed.getHandle(start + index),
    )
  }
  // 원본 파일은 더 쓰지 않아 메모리를 비움
  expect(file.byteLength).toBe(0)
  return { packed, readBlock, restHandles: await listRest(drawing.rest), lastHandle: drawing.lastHandle }
}

test('블록에 이어진 순서대로 객체를 읽고, 파서에는 직접 읽지 않는 객체만 넘김', async () => {
  const { packed, readBlock, restHandles, lastHandle } = await split([
    createObject(
      TYPE.LAYER,
      WALL,
      () => {},
      () => {},
    ),
    ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x46 }),
    createLine(0x40, [0, 1.5, 6000, -2], { next: 0x42 }),
    createEntity(TYPE.HATCH, 0x41, { next: 0x44 }),
    createText(0x42, 'A-101', { next: 0x41 }),
    createMText(0x44, '1F'),
    createObject(
      TYPE.DICTIONARY,
      0x45,
      () => {},
      () => {},
    ),
    createLine(0x46, [0, 0, 1, 1]),
  ])

  expect(readBlock('1F')).toMatchObject([
    { type: 'LINE', handle: '40', layer: '벽체', startPoint: { x: 0, y: 1.5 }, endPoint: { x: 6000, y: -2 } },
    { type: 'TEXT', handle: '42', layer: '0', text: 'A-101', textHeight: 250, styleName: '굴림' },
    '41',
    { type: 'MTEXT', handle: '44', text: '1F', ownerBlockRecordSoftId: '1F' },
    { type: 'LINE', handle: '46' },
  ])
  expect(packed.find('42')).toMatchObject({ type: 'TEXT', text: 'A-101' })
  expect(packed.find('41')).toBeUndefined()
  // 블록의 끝(0x21)은 파서에 쓰이지 않음
  expect(restHandles).toEqual([WALL, MODEL, 0x20, 0x41, 0x45])
  expect(lastHandle).toBe('46')
})

test('미리보기 그림과 다른 프로그램의 자료가 붙은 객체도 읽음', async () => {
  const { readBlock } = await split([
    ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x41 }),
    createLine(0x40, [1, 2, 3, 4], { picture: Uint8Array.of(9, 8, 7) }),
    createLine(0x41, [5, 6, 7, 8], { xdata: Uint8Array.of(1, 2, 3, 4, 5) }),
  ])

  expect(readBlock('1F')).toMatchObject([
    { startPoint: { x: 1, y: 2 }, endPoint: { x: 3, y: 4 } },
    { startPoint: { x: 5, y: 6 }, endPoint: { x: 7, y: 8 } },
  ])
})

test('객체마다 고른 색, 선종류, 선 두께, 숨김', async () => {
  const { readBlock } = await split([
    ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x40 }),
    createText(0x40, 'A', { layer: WALL, isStyled: true }),
  ])

  expect(readBlock('1F')).toMatchObject([
    {
      layer: '벽체',
      lineType: '중심선',
      styleName: '굴림',
      colorIndex: 3,
      lineTypeScale: 0.5,
      lineweight: -2,
      isVisible: false,
    },
  ])
})

test('도면의 문자표로 읽고, 글자 번호로 적은 특수문자를 글자로 바꾸고, 끝맺음 뒤는 버림', async () => {
  const { readBlock } = await split([
    ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x41 }),
    // EUC-KR로 적은 '층', 끝맺음, 남은 글자
    createText(0x40, Uint8Array.of(0x33, 0xc3, 0xfe, 0, 0x41)),
    createText(0x41, String.raw`\U+00D8600`),
  ])

  expect(readBlock('1F')).toMatchObject([{ text: '3층' }, { text: 'Ø600' }])
})

test('속성이 딸린 블록 참조, 확장 사전이 딸린 치수, 끝이나 핸들이 맞지 않는 객체는 파서가 읽음', async () => {
  const { readBlock, restHandles } = await split(
    [
      ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x48 }),
      createInsert(0x40, 0x30, { hasAttributes: true }),
      createEntity(TYPE.ATTRIBUTE, 0x41, { owner: 0x40 }),
      createEntity(TYPE.SEQUENCE_END, 0x42, { owner: 0x40 }),
      createInsert(0x43, 0x30),
      createDimension(0x44, 0x30, '', { dictionary: 0x70 }),
      createDimension(0x45, 0x30, '1,200'),
      createEntity(TYPE.LINE, 0x46, { data: (bits) => bits.add(0, 7) }),
      { ...createLine(0x99, [0, 0, 1, 1]), handle: 0x47 },
      createLine(0x48, [0, 0, 1, 1]),
      ...createBlock(0x30, { name: '문', first: 0x50, last: 0x50 }),
      createLine(0x50, [0, 0, 900, 0], { owner: 0x30 }),
    ],
    { '30': '문' },
  )

  expect(readBlock('1F')).toMatchObject([
    '40',
    '42',
    { type: 'INSERT', name: '문', insertionPoint: { x: 100, y: 200 }, xScale: 1 },
    '44',
    { type: 'DIMENSION', name: '문', styleName: '축척100', text: '1,200', measurement: 1200 },
    '46',
    '47',
    { type: 'LINE' },
  ])
  expect(restHandles).toEqual([MODEL, 0x20, 0x30, 0x31, 0x40, 0x41, 0x42, 0x44, 0x46, 0x47])
})

test('치수마다 딸린 블록은 파서에 넘기지 않고 핸들로 찾되, 파서가 읽을 객체와 얽힌 것은 남김', async () => {
  const { packed, readBlock, restHandles } = await split(
    [
      ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x42 }),
      createDimension(0x40, 0x50),
      createDimension(0x41, 0x60, '', { dictionary: 0x70 }),
      createDimension(0x42, 0x68),
      ...createBlock(0x50, { name: '*D', first: 0x54, last: 0x55 }),
      createLine(0x54, [0, 0, 1200, 0], { owner: 0x50 }),
      createMText(0x55, '1200', { owner: 0x50 }),
      ...createBlock(0x60, { name: '*D', first: 0x64, last: 0x64 }),
      createLine(0x64, [0, 0, 1, 0], { owner: 0x60 }),
      ...createBlock(0x68, { name: '*D', first: 0x6b, last: 0x6b, origin: 5 }),
      createLine(0x6b, [0, 0, 1, 0], { owner: 0x68 }),
      ...createBlock(0x70, { name: '*D', first: 0x74, last: 0x74 }),
      createEntity(TYPE.HATCH, 0x74, { owner: 0x70 }),
    ],
    { '60': '*D7', '68': '*D8', '70': '*D9' },
  )

  const [first, , third] = readBlock('1F')
  expect(first).toMatchObject({ name: '*D#50' })
  expect(third).toMatchObject({ name: '*D8' })
  expect(packed.findLeftOutBlock('*D#50')).toBe('50')
  expect(packed.findLeftOutBlock('*D7')).toBeUndefined()
  expect(readBlock('50')).toMatchObject([
    { type: 'LINE', layer: '벽체' },
    { type: 'MTEXT', text: '1200' },
  ])
  expect(restHandles).toEqual([MODEL, 0x20, 0x41, 0x60, 0x61, 0x68, 0x69, 0x70, 0x71, 0x74])
})

test('그리지 않는 점은 빼고, 레이어별 객체 수에는 셈', async () => {
  const { packed, readBlock } = await split([
    ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x42 }),
    createLine(0x40, [0, 0, 1, 1]),
    createPoint(0x41),
    createLine(0x42, [2, 2, 3, 3]),
  ])

  expect(readBlock('1F')).toMatchObject([{ handle: '40' }, { handle: '42' }])
  expect([...packed.layerCounts]).toEqual([
    ['벽체', 2],
    ['Defpoints', 1],
  ])
})

test('마지막 객체까지 이어지지 않는 블록은 파서가 읽음', async () => {
  const { packed, readBlock, restHandles } = await split([
    ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x42 }),
    createLine(0x40, [0, 0, 1, 1], { next: 0x99 }),
    createLine(0x42, [0, 0, 1, 1]),
    ...createBlock(0x50, { name: '문', first: 0x54, last: 0x54, isRelative: true }),
    createLine(0x54, [0, 0, 1, 1], { owner: 0x50 }),
  ])

  expect(packed.getRange('1F')).toBeUndefined()
  expect(readBlock('50')).toMatchObject([{ handle: '54' }])
  expect(restHandles).toEqual([MODEL, 0x20, 0x40, 0x42, 0x50, 0x51])
})

const SPACE = { name: '*Model_Space', owner: undefined }
const WINDOW = { name: '창', owner: MODEL }

test.each([
  { title: '모형 공간의 순서에 낀 블록의 객체', outer: SPACE, inner: { name: '문', owner: 0x30 } },
  { title: '블록의 순서에 낀 다른 블록의 객체', outer: WINDOW, inner: { name: '문', owner: 0x30 } },
  { title: '블록의 순서에 낀 모형 공간의 객체', outer: WINDOW, inner: SPACE },
])('바로 뒤의 객체로만 이어진 파일에서 $title는 제 블록이 읽음', async ({ outer, inner }) => {
  const { packed, readBlock } = await split([
    ...createBlock(MODEL, { name: outer.name, first: 0x40, last: 0x60 }),
    ...createBlock(0x30, { name: inner.name, first: 0x54, last: 0x55 }),
    createLine(0x40, [0, 0, 1, 1], { owner: outer.owner }),
    createLine(0x54, [0, 0, 1, 1], { owner: inner.owner }),
    createLine(0x55, [0, 0, 1, 1], { owner: inner.owner }),
    createLine(0x60, [0, 0, 1, 1], { owner: outer.owner }),
  ])

  expect(packed.getRange('1F')).toBeUndefined()
  expect(readBlock('30')).toMatchObject([{ handle: '54' }, { handle: '55' }])
})

test('종이 공간의 객체도 직접 읽음', async () => {
  const { restHandles } = await split([
    ...createBlock(MODEL, { name: '*Paper_Space', first: 0x40, last: 0x40 }),
    createLine(0x40, [0, 0, 1, 1], { owner: 'paper' }),
  ])

  expect(restHandles).toEqual([MODEL, 0x20])
})

test('치수에 딸린 블록의 순서가 일부 객체에만 닿으면 블록과 나머지 객체를 파서가 읽음', async () => {
  const { restHandles } = await split([
    ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x40 }),
    createDimension(0x40, 0x50),
    ...createBlock(0x50, { name: '*D', first: 0x54, last: 0x54 }),
    createLine(0x54, [0, 0, 1200, 0], { owner: 0x50 }),
    createMText(0x55, '1200', { owner: 0x50 }),
  ])

  expect(restHandles).toEqual([MODEL, 0x20, 0x50, 0x51, 0x55])
})

test('찾는 문자가 든 객체만 고름. 블록 참조와 치수는 블록 안의 문자까지 봄', async () => {
  const { packed } = await split(
    [
      ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x47 }),
      createLine(0x40, [0, 0, 1, 1]),
      createText(0x41, 'FD-1'),
      createText(0x42, 'SD-2'),
      createInsert(0x43, 0x50),
      createInsert(0x44, 0x60),
      createDimension(0x45, 0x60, 'FD'),
      createDimension(0x46, 0x60),
      // 파서가 통째로 읽은 블록
      createInsert(0x47, 0x90),
      ...createBlock(0x50, { name: '문', first: 0x54, last: 0x55 }),
      createLine(0x54, [0, 0, 1, 0], { owner: 0x50 }),
      createMText(0x55, 'FD', { owner: 0x50 }),
      ...createBlock(0x60, { name: '점', first: 0x64, last: 0x64 }),
      createLine(0x64, [0, 0, 1, 0], { owner: 0x60 }),
    ],
    { '50': '문', '60': '점' },
  )
  const listFound = (parsedTextBlocks: string[]) => {
    const found = packed.findTexts((text) => text.includes('FD'), new Set(parsedTextBlocks))
    return [...found.keys()].filter((position) => found[position]).map((position) => packed.getHandle(position))
  }

  expect(listFound([])).toEqual(['41', '43', '45', '47', '55'])
  // 직접 읽은 객체에는 문자가 없지만 파서가 읽은 문자가 있는 블록
  expect(listFound(['60'])).toEqual(['41', '43', '44', '45', '46', '47', '55'])
})

test('지시선의 글을 찾을 때는 여러 줄 문자와, 종류를 알 수 없는 파서의 객체만 봄', async () => {
  const { packed } = await split([
    ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x43 }),
    createLine(0x40, [0, 0, 1, 1]),
    createMText(0x41, 'FD'),
    createText(0x42, 'FD'),
    createEntity(TYPE.HATCH, 0x43),
  ])

  expect([0, 1, 2, 3].filter((position) => packed.canBeMText(position))).toEqual([1, 3])
})

const LINES = [
  ...createBlock(MODEL, { name: '*Model_Space', first: 0x40, last: 0x41 }),
  createLine(0x40, [0, 0, 1, 1]),
  createLine(0x41, [0, 0, 1, 1]),
]

test.each([
  ['다른 형식', (file: Uint8Array) => file.fill(0x38, 5, 6)],
  ['끝이 잘린 파일', (file: Uint8Array) => file.slice(0, -2)],
  ['위치표의 크기가 틀린 파일', (file: Uint8Array) => file.fill(file[0x30] - 4, 0x30, 0x31)],
  ['객체가 파일의 끝을 넘는 파일', (file: Uint8Array) => file.fill(0x7f, OBJECT_START, OBJECT_START + 2)],
  ['객체 사이에 다른 구역이 있는 파일', (file: Uint8Array) => file.fill(OBJECT_START, 0x1a, 0x1b)],
  ['핸들이 겹치는 파일', () => new Uint8Array(createDwg([...LINES, LINES[0]]))],
])('%s은 나누지 않음', async (_, damage) => {
  const file = damage(new Uint8Array(createDwg(LINES)))
  expect(await runInSlices(splitDrawing(file.slice().buffer))).toBeUndefined()
})
