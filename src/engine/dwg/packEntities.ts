import type { ToText } from './annotationFields'
import { BitReader } from './bitReader'
import { type BlockChain, STEP_SIZE } from './blockChain'
import { DEFAULT_LAYER, toHandleText } from './entityDecoder'
import type { Names } from './entityFields'
import type { FileLayout } from './fileLayout'
import { lowerBound } from './lowerBound'
import type { Model } from './model'
import { getContentSize, getSizeLength, OBJECT_TYPE, readEntityHeader, readReferences } from './objectHeader'
import { LEFT_OUT_BLOCK_PREFIX, NOT_PACKED, PackedEntities } from './packedEntities'

type PackOptions = {
  layout: FileLayout
  chains: BlockChain[]
  // 직접 읽는 객체인지. 객체의 번호마다 하나씩
  isDirect: Uint8Array
  toText: ToText
  tables: Model['tables']
  isUndrawnPoint: (blockName: string, layer: string) => boolean
}

function toNames(entries: { handle: string; name: string }[]): ReadonlyMap<number, string> {
  return new Map(entries.map(({ handle, name }) => [parseInt(handle, 16), name]))
}

function readNames({ BLOCK_RECORD, LAYER, LTYPE, STYLE, DIMSTYLE }: Model['tables'], blockHandles: Uint32Array): Names {
  const blocks = toNames(BLOCK_RECORD.entries)
  const isBlock = (handle: number) =>
    blockHandles[lowerBound(blockHandles.length, (at) => blockHandles[at] < handle)] === handle
  return {
    layers: toNames(LAYER.entries),
    lineTypes: toNames(LTYPE.entries),
    textStyles: toNames(STYLE.entries),
    dimensionStyles: toNames(DIMSTYLE.entries),
    blocks: {
      get: (handle) =>
        blocks.get(handle) ?? (isBlock(handle) ? `${LEFT_OUT_BLOCK_PREFIX}${toHandleText(handle)}` : undefined),
    },
  }
}

// 파일에서 직접 읽는 객체의 원본만 블록 순서로 모음. 파일 전체는 이 뒤로 필요 없음
export function* packEntities({
  layout,
  chains,
  isDirect,
  toText,
  tables,
  isUndrawnPoint,
}: PackOptions): Generator<void, PackedEntities> {
  const { bytes, handles, offsets } = layout
  const reader = new BitReader(bytes)
  const blockHandles = Uint32Array.from(chains, ({ blockIndex }) => handles[blockIndex])
  const names = readNames(tables, blockHandles)
  const layerCounts = new Map<string, number>()

  const countLayer = (index: number, blockName: string): boolean => {
    const header = readEntityHeader(reader, offsets[index])
    const layer = names.layers.get(readReferences(reader, header).layer) ?? DEFAULT_LAYER
    layerCounts.set(layer, (layerCounts.get(layer) ?? 0) + 1)
    return header.type !== OBJECT_TYPE.POINT || !isUndrawnPoint(blockName, layer)
  }
  const kept: number[][] = []
  for (const { blockIndex, indexes } of chains) {
    const blockName = names.blocks.get(handles[blockIndex]) ?? ''
    const keptIndexes: number[] = []
    for (const [order, index] of indexes.entries()) {
      if (!isDirect[index] || countLayer(index, blockName)) keptIndexes.push(index)
      if (order % STEP_SIZE === 0) yield
    }
    kept.push(keptIndexes)
  }

  const count = kept.reduce((sum, { length }) => sum + length, 0)
  const packedHandles = new Uint32Array(count)
  const packedOffsets = new Uint32Array(count).fill(NOT_PACKED)
  const blockStarts = new Uint32Array(chains.length + 1)
  const positions = new Uint32Array(handles.length).fill(NOT_PACKED)
  let position = 0
  let size = 0
  kept.forEach((indexes, block) => {
    for (const index of indexes) {
      packedHandles[position] = handles[index]
      if (isDirect[index]) {
        packedOffsets[position] = size
        positions[index] = position
        size += getSizeLength(bytes, offsets[index]) + getContentSize(bytes, offsets[index])
      }
      position++
    }
    blockStarts[block + 1] = position
  })

  const packedBytes = new Uint8Array(size)
  for (const [index, at] of positions.entries()) {
    if (index % STEP_SIZE === 0) yield
    if (at === NOT_PACKED) continue
    const start = offsets[index]
    const end = start + getSizeLength(bytes, start) + getContentSize(bytes, start)
    packedBytes.set(bytes.subarray(start, end), packedOffsets[at])
  }
  return new PackedEntities(
    {
      bytes: packedBytes,
      handles: packedHandles,
      offsets: packedOffsets,
      order: positions.filter((at) => at !== NOT_PACKED),
      blockHandles,
      blockStarts,
      layerCounts,
    },
    toText,
    names,
  )
}
