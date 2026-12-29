import type { BitReader } from './bitReader'
import type { FileLayout } from './fileLayout'
import { lowerBound } from './lowerBound'
import {
  isEntityType,
  OBJECT_TYPE,
  readEntityHeader,
  readObjectStart,
  readReferences,
  readType,
  skipHandles,
} from './objectHeader'

export type BlockChain = {
  blockIndex: number
  // 블록의 이름이 적힌 객체(BLOCK)의 번호
  nameIndex: number
  // 치수마다 딸린 익명 블록인지. 기준점이 원점인 것만
  isDimension: boolean
  // 블록에 든 객체의 번호를 그리는 순서로 놓은 것
  indexes: number[]
}

export type BlockChains = {
  chains: BlockChain[]
  // 블록의 번호마다 첫 객체의 핸들이 적힌 자리(비트 단위). 끝까지 이어지지 않는 블록도 들어 있음
  firstPositions: Map<number, number>
}

// 속성 정의와 블록, 폴리선에 딸린 객체(ATTRIB, ATTDEF, VERTEX). 파서가 순서에서 건너뛰고 따로 붙임
const SKIPPED_TYPES = new Set([2, 3, 10, 11, 12, 13, 14])

// 치수에 딸린 블록의 이름은 *D, 모형 공간은 *Model_Space, 종이 공간은 *Paper_Space로 시작함
const ASTERISK = 0x2a
const LETTER_D = 0x44
const LETTER_M = 0x4d
const LETTER_P = 0x50
// 모형 공간과 종이 공간의 객체에 든 블록의 핸들 대신 적힌 번호
const SPACE_MODES = new Map([
  [LETTER_M, 2],
  [LETTER_P, 1],
])

type Block = NonNullable<ReturnType<typeof readBlock>>

function readBlock(reader: BitReader, offset: number) {
  const { handle, handleStart, end } = readObjectStart(reader, offset)
  const reactorCount = reader.bitLong()
  const [first, second] = reader.text()
  reader.bit()
  reader.bitShort()
  reader.bit()
  reader.bit() // 이름 없는 블록인지
  reader.bit() // 속성이 있는지
  const isExternal = reader.bit() + reader.bit() > 0
  // 다른 파일을 가리키는 블록에는 첫 객체가 적혀 있지 않음
  if (isExternal) return undefined
  reader.bit() // 다른 파일을 읽어 왔는지
  const { x, y, z } = reader.point3d()
  const isDimension = first === ASTERISK && second === LETTER_D && x === 0 && y === 0 && z === 0
  reader.position = handleStart
  reader.handle(handle) // 블록 목록
  skipHandles(reader, reactorCount, end)
  reader.handle(handle) // 확장 사전
  reader.handle(handle) // 늘 비어 있는 자리
  const name = reader.handle(handle)
  const firstPosition = reader.position
  return {
    handle,
    spaceMode: first === ASTERISK ? SPACE_MODES.get(second) : undefined,
    isDimension,
    name,
    firstPosition,
    first: reader.handle(handle),
    last: reader.handle(handle),
  }
}

// 나눠 하는 계산이 객체를 이만큼 볼 때마다 멈춤
export const STEP_SIZE = 1000

// 블록마다 든 객체와 순서. 이 형식은 블록에 첫 객체와 마지막 객체만 적고, 그 사이는 객체마다 다음 객체를 적거나 바로 뒤의 객체로 이어짐.
// 마지막 객체까지 이어지지 않거나 다른 블록의 객체로 넘어가는 블록은 chains에서 빼고, 그 안의 객체는 파서가 소유를 보고 찾음
export function* readBlockChains(reader: BitReader, layout: FileLayout): Generator<void, BlockChains> {
  const { handles, offsets, entityClasses } = layout
  const find = (handle: number): number => {
    const index = lowerBound(handles.length, (at) => handles[at] < handle)
    return handles[index] === handle ? index : -1
  }
  const types = Uint16Array.from(offsets, (offset) => readType(reader, offset))
  const isUsed = new Uint8Array(handles.length)

  const findFollowing = (index: number): number => {
    let following = index + 1
    while (following < types.length && !isEntityType(types[following], entityClasses)) following++
    return following < types.length ? following : -1
  }

  function* follow(block: Block): Generator<void, number[] | undefined> {
    const first = find(block.first)
    const last = find(block.last)
    const visited: number[] = []
    let index = first
    while (index >= 0 && !isUsed[index] && isEntityType(types[index], entityClasses)) {
      const header = readEntityHeader(reader, offsets[index])
      const { owner, next } = readReferences(reader, header)
      const isOther = header.ownerMode === 0 ? owner !== block.handle : header.ownerMode !== block.spaceMode
      // 속성과 꼭짓점은 블록이 아니라 딸린 객체를 소유로 적음
      if (isOther && (header.ownerMode !== 0 || types[find(owner)] === OBJECT_TYPE.BLOCK_HEADER)) break
      isUsed[index] = 1
      visited.push(index)
      // 처음과 마지막 객체는 종류와 상관없이 블록에 적힌 대로 넣음
      if (index === last) return visited.filter((at) => at === first || at === last || !SKIPPED_TYPES.has(types[at]))
      index = next === 0 ? findFollowing(index) : find(next)
      if (visited.length % STEP_SIZE === 0) yield
    }
    for (const used of visited) isUsed[used] = 0
    return undefined
  }

  const chains: BlockChain[] = []
  const firstPositions = new Map<number, number>()
  for (const [index, type] of types.entries()) {
    if (type !== OBJECT_TYPE.BLOCK_HEADER) continue
    yield
    const block = readBlock(reader, offsets[index])
    if (!block) continue
    firstPositions.set(index, block.firstPosition)
    const indexes = yield* follow(block)
    if (!indexes) continue
    chains.push({ blockIndex: index, nameIndex: find(block.name), isDimension: block.isDimension, indexes })
  }
  return { chains, firstPositions }
}
