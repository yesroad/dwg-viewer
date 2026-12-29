import { acdbDwgCodePageToEncoding } from '@mlightcad/data-model'
import { BitReader } from './bitReader'
import { readBlockChains, STEP_SIZE } from './blockChain'
import { canDecodeEntity, toHandleText } from './entityDecoder'
import { readFileLayout, writeFile } from './fileLayout'
import type { Model } from './model'
import {
  isEntityType,
  OBJECT_TYPE,
  readBlockReference,
  readEntityHeader,
  readReferences,
  readType,
} from './objectHeader'
import { packEntities } from './packEntities'
import type { PackedEntities } from './packedEntities'

export type SplitDrawing = {
  // 표와 블록, 드문 종류의 객체만 담은 DWG
  rest: ArrayBuffer
  lastHandle: string
  // 나머지 객체. 파서가 rest에서 읽은 이름표가 있어야 읽을 수 있음. isUndrawnPoint가 고른 점은 뺌. 부르고 나면 원본 파일은 비워짐
  pack: (
    tables: Model['tables'],
    isUndrawnPoint: (blockName: string, layer: string) => boolean,
  ) => Generator<void, PackedEntities>
}

// 도면에 특수문자를 유니코드 번호로 적는 표기
const UNICODE_ESCAPE = /\\U\+([0-9A-Fa-f]{4})/g

function createTextReader(codePage: number) {
  const decoder = new TextDecoder(acdbDwgCodePageToEncoding(codePage) ?? 'utf-8')
  return (bytes: Uint8Array): string => {
    const end = bytes.indexOf(0)
    const text = decoder.decode(end < 0 ? bytes : bytes.subarray(0, end))
    return text.replace(UNICODE_ESCAPE, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
  }
}

function clearBits(content: Uint8Array, start: number, end: number) {
  for (let bit = start; bit < end; bit++) content[bit >> 3] &= ~(0x80 >> (bit & 7))
}

// 블록이 가리키는 첫 객체를 지움. 옆의 객체가 빠져 순서가 끊긴 채로 두면 파서가 다른 블록의 객체로 넘어감.
// 핸들은 적는 방식 4비트, 크기 4비트, 값의 차례. 방식까지 4(0100, 값 그대로)로 바꾸는 것은, 이 블록에서 떨어진 거리로 적은 핸들은 값이 0이어도 옆의 객체를 가리키기 때문
function clearFirstEntity(content: Uint8Array, position: number) {
  const reader = new BitReader(content)
  reader.position = position
  const size = reader.byte() & 15
  clearBits(content, position, position + 4)
  content[(position + 1) >> 3] |= 0x80 >> ((position + 1) & 7)
  clearBits(content, position + 8, position + 8 + size * 8)
}

// 파서(wasm)는 파일 전체를 객체마다 큰 구조체로 펼치고, 그것을 다시 JS 값으로 바꿔 한꺼번에 넘김. 100MB 도면은 이 동안 메모리가 4GB를 넘어 휴대폰에서 페이지가 죽음.
// 객체의 대부분은 선, 문자, 치수 같은 흔한 종류라, 그것은 여기서 필요한 순간에 읽고 파서에는 나머지만 넘김.
// 2000 형식(AC1015)만 나눔. 뒤의 형식은 파일을 압축해 담음
export function* splitDrawing(data: ArrayBuffer): Generator<void, SplitDrawing | undefined> {
  const bytes = new Uint8Array(data)
  const layout = readFileLayout(bytes)
  if (!layout) return undefined
  const { handles, offsets } = layout
  const reader = new BitReader(bytes)
  const toText = createTextReader(layout.codePage)

  const { chains, firstPositions } = yield* readBlockChains(reader, layout)
  const isDirect = new Uint8Array(handles.length)
  for (const { indexes } of chains) {
    for (const [order, index] of indexes.entries()) {
      isDirect[index] = canDecodeEntity(reader, offsets[index], handles[index]) ? 1 : 0
      if (order % STEP_SIZE === 0) yield
    }
  }

  // 파서에 넘길 객체
  const isRest = Uint8Array.from(offsets, (offset, index) =>
    isDirect[index] || readType(reader, offset) === OBJECT_TYPE.ENDBLK ? 0 : 1,
  )
  yield
  const listRest = () => handles.map((_, index) => index).filter((index) => isRest[index])
  // 치수마다 딸린 블록은 파서가 하나에 메모리를 1.5KB씩 써서, 치수가 7만 개면 100MB를 넘음. 안의 객체를 모두 직접 읽는 것은 블록까지 뺌. 파서가 읽을 객체가 가리키거나 그 객체가 든 블록은 파서가 찾을 수 있게 남김
  const usedBlocks = new Set<number | undefined>()
  for (const index of listRest()) {
    const offset = offsets[index]
    const type = readType(reader, offset)
    if (type === OBJECT_TYPE.BLOCK || !isEntityType(type, layout.entityClasses)) continue
    usedBlocks.add(readBlockReference(reader, offset))
    usedBlocks.add(readReferences(reader, readEntityHeader(reader, offset)).owner)
  }
  for (const { blockIndex, nameIndex, isDimension } of chains) {
    if (!isDimension || usedBlocks.has(handles[blockIndex])) continue
    isRest[blockIndex] = 0
    isRest[nameIndex] = 0
  }

  yield
  const rest = writeFile(layout, listRest(), (content, index) => {
    const position = firstPositions.get(index)
    if (position !== undefined) clearFirstEntity(content, position - offsets[index] * 8)
  })
  return {
    rest,
    lastHandle: toHandleText(handles[handles.length - 1]),
    *pack(tables, isUndrawnPoint) {
      const packed = yield* packEntities({ layout, chains, isDirect, toText, tables, isUndrawnPoint })
      // 엔진은 도면을 다 그릴 때까지 파일을 통째로 들고 있음. 넘겨 버리면 누가 들고 있든 메모리가 풀림
      structuredClone(data, { transfer: [data] })
      return packed
    },
  }
}
