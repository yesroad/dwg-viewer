import type { ToText } from './annotationFields'
import { BitReader } from './bitReader'
import { decodeEntity, readEntityText, toHandleText } from './entityDecoder'
import type { Names } from './entityFields'
import { lowerBound } from './lowerBound'
import type { ParsedEntity } from './model'
import { isDimensionType, OBJECT_TYPE, readBlockReference, readType } from './objectHeader'

// 파서가 읽은 객체의 offsets 값. 원본을 담지 않음
export const NOT_PACKED = 0xffffffff
// 파서에 넘기지 않은 블록의 이름 앞에 붙이는 말. 뒤에 핸들을 붙여 이름만으로 찾음. 도면에 적힌 이름은 *D 뒤에 숫자만 와서 겹치지 않음
export const LEFT_OUT_BLOCK_PREFIX = '*D#'

// isMText가 참이면 여러 줄 문자의 서식 코드가 섞인 글
export type IsTextMatch = (text: string, isMText: boolean) => boolean

export type PackedLists = {
  // 객체의 원본을 블록마다 그리는 순서대로 이어 붙인 것
  bytes: Uint8Array
  // 객체마다의 핸들과 bytes에서의 자리
  handles: Uint32Array
  offsets: Uint32Array
  // 원본을 담은 객체를 핸들이 작은 것부터 센 순서
  order: Uint32Array
  // 블록의 핸들(작은 것부터)과 블록마다의 첫 객체. blockStarts는 끝을 알 수 있게 하나 더 김
  blockHandles: Uint32Array
  blockStarts: Uint32Array
  // 담지 않고 뺀 점까지 센 레이어별 객체 수
  layerCounts: ReadonlyMap<string, number>
}

// 직접 읽는 객체를 원본 바이트로 들고 있다가 하나씩 읽어 주는 곳. 객체 하나가 엔진의 객체로는 800바이트쯤, 원본으로는 70바이트쯤
export class PackedEntities {
  readonly layerCounts: ReadonlyMap<string, number>
  private readonly lists: PackedLists
  private readonly reader: BitReader
  private readonly toText: ToText
  private readonly names: Names

  constructor(lists: PackedLists, toText: ToText, names: Names) {
    this.layerCounts = lists.layerCounts
    this.lists = lists
    this.reader = new BitReader(lists.bytes)
    this.toText = toText
    this.names = names
  }

  // 블록에 든 객체의 자리
  getRange(blockHandle: string): { start: number; end: number } | undefined {
    const { blockStarts } = this.lists
    const block = this.findBlock(parseInt(blockHandle, 16))
    return block < 0 ? undefined : { start: blockStarts[block], end: blockStarts[block + 1] }
  }

  // 파서에 넘기지 않은 블록의 핸들
  findLeftOutBlock(name: string): string | undefined {
    const handle = name.slice(LEFT_OUT_BLOCK_PREFIX.length)
    return name.startsWith(LEFT_OUT_BLOCK_PREFIX) && this.getRange(handle) ? handle : undefined
  }

  isPacked(position: number): boolean {
    return this.lists.offsets[position] !== NOT_PACKED
  }

  // 파서가 읽은 객체는 여기서 볼 수 없어 늘 참
  canBeMText(position: number): boolean {
    return !this.isPacked(position) || readType(this.reader, this.lists.offsets[position]) === OBJECT_TYPE.MTEXT
  }

  getHandle(position: number): string {
    return toHandleText(this.lists.handles[position])
  }

  read(position: number, owner: string): ParsedEntity | undefined {
    return decodeEntity(this.reader, this.lists.offsets[position], this.toText, this.names, owner)
  }

  find(handleText: string): ParsedEntity | undefined {
    const { handles, order, blockHandles, blockStarts } = this.lists
    const handle = parseInt(handleText, 16)
    const position = order[lowerBound(order.length, (at) => handles[order[at]] < handle)]
    // 숫자로 읽히는 앞부분만 같은 이름을 거름
    if (position === undefined || this.getHandle(position) !== handleText) return undefined
    const block = lowerBound(blockStarts.length, (at) => blockStarts[at] <= position) - 1
    return this.read(position, toHandleText(blockHandles[block]))
  }

  // 찾는 문자가 든 객체의 자리마다 1. 블록 참조와 치수는 블록 안에 그런 문자가 있으면 1.
  // 파서가 읽은 객체는 여기서 볼 수 없어 늘 1이고, 그중 문자가 든 블록은 parsedTextBlocks로 받음
  findTexts(isMatch: IsTextMatch, parsedTextBlocks: ReadonlySet<string>): Uint8Array {
    const { offsets, blockHandles, blockStarts } = this.lists
    const found = new Uint8Array(offsets.length)
    const isVisited = new Uint8Array(blockHandles.length)
    const hasText = Uint8Array.from(blockHandles, (handle) => (parsedTextBlocks.has(toHandleText(handle)) ? 1 : 0))

    const visitObject = (offset: number): boolean => {
      const type = readType(this.reader, offset)
      const reference = readBlockReference(this.reader, offset)
      if (reference !== undefined && visitBlock(this.findBlock(reference))) return true
      if (type !== OBJECT_TYPE.TEXT && type !== OBJECT_TYPE.MTEXT && !isDimensionType(type)) return false
      const text = readEntityText(this.reader, offset, this.toText)
      return text !== undefined && isMatch(text, type !== OBJECT_TYPE.TEXT)
    }
    const visitBlock = (block: number): boolean => {
      if (block < 0) return true
      if (isVisited[block]) return hasText[block] === 1
      isVisited[block] = 1
      for (let position = blockStarts[block]; position < blockStarts[block + 1]; position++) {
        if (!this.isPacked(position)) found[position] = 1
        else if (visitObject(offsets[position])) found[position] = hasText[block] = 1
      }
      return hasText[block] === 1
    }
    blockHandles.forEach((_, block) => visitBlock(block))
    return found
  }

  private findBlock(handle: number): number {
    const { blockHandles } = this.lists
    const block = lowerBound(blockHandles.length, (at) => blockHandles[at] < handle)
    return blockHandles[block] === handle ? block : -1
  }
}
