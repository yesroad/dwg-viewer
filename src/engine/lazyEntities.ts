import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import {
  AcDbBlockTable,
  AcDbBlockTableRecord,
  AcDbDatabase,
  type AcDbEntity,
  AcDbHatchAssociationIndex,
  AcDbLeader,
  AcDbObjectIterator,
} from '@mlightcad/data-model'
import type { ParsedEntity } from './dwg/model'
import { LEFT_OUT_BLOCK_PREFIX, type PackedEntities } from './dwg/packedEntities'

type Source = {
  packed: PackedEntities
  convert: (parsed: ParsedEntity) => AcDbEntity | undefined
  // 거리를 재는 동안 훑은 블록의 객체
  walked?: Map<string, AcDbEntity[]>
  // 지시선의 글을 찾느라 만든 여러 줄 문자. 메모리가 모자라면 브라우저가 버림
  mtexts?: { blockId: string; entities: WeakRef<AcDbEntity[]> }
}
type Range = { start: number; end: number }

// 거리를 재는 동안 들고 있는 객체의 수. 하나가 800바이트쯤
const WALKED_LIMIT = 100_000

const sources = new WeakMap<AcDbDatabase, Source>()

// 한꺼번에 배열로 만들지 않고 하나씩 넘기는 반복자. 모형 공간은 객체가 20만 개라 배열로 만들면 그때마다 메모리 200MB
class LazyIterator extends AcDbObjectIterator<AcDbEntity> {
  private readonly entities: Iterator<AcDbEntity, undefined>
  private readonly total: number

  constructor(entities: Iterator<AcDbEntity, undefined>, total: number) {
    super([])
    this.entities = entities
    this.total = total
  }

  override get count(): number {
    return this.total
  }

  override toArray(): AcDbEntity[] {
    return [...this]
  }

  override next(): IteratorResult<AcDbEntity, null> {
    const { value } = this.entities.next()
    return value ? { value, done: false } : { value: null, done: true }
  }
}

// 도면에 넣을 때 엔진이 채우는 값까지 채움
function createEntity(database: AcDbDatabase, { convert }: Source, parsed: ParsedEntity | undefined) {
  const entity = parsed && convert(parsed)
  if (!entity) return undefined
  entity.database = database
  database.ensureEntityStyleDefaults(entity)
  entity.resolveEffectiveProperties()
  return entity
}

// 파서에 넘기지 않은 치수 블록
function createBlock(database: AcDbDatabase, handle: string): AcDbBlockTableRecord {
  const block = new AcDbBlockTableRecord()
  block.name = LEFT_OUT_BLOCK_PREFIX + handle
  block.ownerId = database.tables.blockTable.objectId
  block.objectId = handle
  block.database = database
  return block
}

export function* readEntities(
  block: AcDbBlockTableRecord,
  source: Source,
  { start, end }: Range,
  isPicked = (_position: number) => true,
): Generator<AcDbEntity, undefined> {
  const { packed } = source
  const { database, objectId } = block
  const parsed = new Map(listParsedEntities(block).map((entity) => [entity.objectId, entity]))
  for (let position = start; position < end; position++) {
    if (!isPicked(position)) continue
    const handle = packed.getHandle(position)
    const entity = packed.isPacked(position)
      ? createEntity(database, source, packed.read(position, objectId))
      : parsed.get(handle)
    parsed.delete(handle)
    if (entity) yield entity
  }
  // 순서에 들지 않은 객체(속성 정의)와 다 연 뒤에 넣은 객체는 맨 뒤에
  yield* parsed.values()
}

function countEntities(block: AcDbBlockTableRecord, { packed }: Source, { start, end }: Range): number {
  let count = listParsedEntities(block).length
  for (let position = start; position < end; position++) if (packed.isPacked(position)) count++
  return count
}

function listMTexts(block: AcDbBlockTableRecord, source: Source, range: Range): AcDbEntity[] {
  const { packed, mtexts } = source
  const found = mtexts?.blockId === block.objectId ? mtexts.entities.deref() : undefined
  if (found) return found
  const entities = [...readEntities(block, source, range, (position) => packed.canBeMText(position))]
  source.mtexts = { blockId: block.objectId, entities: new WeakRef(entities) }
  return entities
}

function listWalked(block: AcDbBlockTableRecord, source: Source, range: Range): AcDbEntity[] | undefined {
  const { walked } = source
  if (!walked || range.end - range.start > WALKED_LIMIT) return undefined
  const found = walked.get(block.objectId)
  if (found) return found
  const entities = [...readEntities(block, source, range)]
  const total = [...walked.values()].reduce((sum, { length }) => sum + length, entities.length)
  if (total > WALKED_LIMIT) walked.clear()
  walked.set(block.objectId, entities)
  return entities
}

// 거리를 재는 동안 훑은 블록의 객체를 들고 있음. 스냅은 커서를 옮길 때마다, 닿은 선마다 그 블록을 처음부터 훑어 선을 찾음
export async function keepWalkedBlocks(database: AcDbDatabase, run: () => Promise<void>): Promise<void> {
  const source = sources.get(database)
  if (source) source.walked = new Map()
  await run()
  if (source) source.walked = undefined
}

// 엔진이 도면 자료로 들고 있는 객체. 직접 읽는 종류(선, 문자, 치수 등)는 빠짐
export function listParsedEntities(block: AcDbBlockTableRecord): readonly AcDbEntity[] {
  return block['_entities']
}

export function hasLazyEntities(database: AcDbDatabase): boolean {
  return sources.has(database)
}

export function getLazySource(database: AcDbDatabase): Source | undefined {
  return sources.get(database)
}

export function setLazyEntities(database: AcDbDatabase, source: Source): void {
  sources.set(database, source)
}

export function dropLazyEntities(database: AcDbDatabase): void {
  sources.delete(database)
}

// 엔진은 도면의 객체를 모두 만들어 들고 있음. 객체가 100만 개인 도면은 이것만 600MB라, 원본에서 읽는 도면은 엔진이 블록을 훑거나 핸들로 찾을 때마다 그 객체를 새로 만들어 줌. 만드는 데는 하나에 1µs쯤
export function setupLazyEntities(): void {
  const { newIterator } = AcDbBlockTableRecord.prototype
  const { getAt } = AcDbBlockTable.prototype
  const { getObjectById } = AcDbDatabase.prototype
  const resolveAssociatedMText = AcDbLeader.prototype['resolveAssociatedMText']
  const isOpenSceneCurrent = AcApDocManager.prototype['isOpenSceneCurrent']
  let isFindingMText = false
  let isCheckingScene = false

  AcDbBlockTableRecord.prototype.newIterator = function () {
    const source = this['_database'] && sources.get(this['_database'])
    const range = source?.packed.getRange(this.objectId)
    if (!source || !range) return newIterator.call(this)
    if (isCheckingScene) {
      isCheckingScene = false
      return newIterator.call(this)
    }
    const listed = isFindingMText ? listMTexts(this, source, range) : listWalked(this, source, range)
    if (listed) return new AcDbObjectIterator(listed)
    return new LazyIterator(readEntities(this, source, range), countEntities(this, source, range))
  }
  // 엔진은 글이 이어져 있지 않은 지시선마다 같은 블록의 여러 줄 문자를 모두 견주어 가까운 것을 찾음. 다른 객체까지 만들면 지시선 하나에 0.2초
  AcDbLeader.prototype['resolveAssociatedMText'] = function () {
    isFindingMText = true
    try {
      return resolveAssociatedMText.call(this)
    } finally {
      isFindingMText = false
    }
  }
  // 엔진은 다 그린 뒤에 화면이 비어 있지 않은지 보려고, 이 함수를 부르고 바로 도면의 객체를 모두 훑어 셈. 100MB 도면에서는 세기만 하는 데 메모리 1GB를 만들었다 버림. 하나라도 있는지만 보는 검사라 파서가 읽은 객체만 넘김
  AcApDocManager.prototype['isOpenSceneCurrent'] = function (this: AcApDocManager, ...args: unknown[]) {
    isCheckingScene = true
    queueMicrotask(() => {
      isCheckingScene = false
    })
    return isOpenSceneCurrent.apply(this, args)
  }
  AcDbBlockTable.prototype.getAt = function (name) {
    const found = getAt.call(this, name)
    if (found) return found
    const handle = sources.get(this.database)?.packed.findLeftOutBlock(this['normalizeName'](name))
    return handle === undefined ? undefined : createBlock(this.database, handle)
  }
  AcDbDatabase.prototype.getObjectById = function (id, openErased) {
    const found = getObjectById.call(this, id, openErased)
    if (found) return found
    const source = sources.get(this)
    if (!source) return undefined
    const entity = createEntity(this, source, source.packed.find(id))
    return entity ?? (source.packed.getRange(id) ? createBlock(this, id) : undefined)
  }
  // 해치의 경계를 이루는 객체를 모두 훑어 적어 두는 일. 그 객체를 고칠 때 해치도 따라 고치거나 둘을 함께 고를 때만 쓰임
  AcDbHatchAssociationIndex.prototype.rebuildIndex = () => {}
}
