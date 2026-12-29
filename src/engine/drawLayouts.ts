import { AcApDocManager, AcTrView2d } from '@mlightcad/cad-simple-viewer'
import {
  type AcDbBlockTableRecord,
  type AcDbConversionProgressCallback,
  type AcDbDatabase,
  AcDbEntity,
  AcDbRegenerator,
} from '@mlightcad/data-model'
import { AcTrMTextRenderer } from '@mlightcad/three-renderer'
import { OPEN_CHUNK_SIZE } from '@/constants/limits'
import { hasLazyEntities } from './lazyEntities'

// 레이어가 꺼졌거나 동결돼 그리지 않고 넘어간 객체의 핸들. 레이어 이름마다 모음
const hiddenIds = new WeakMap<AcDbDatabase, Map<string, string[]>>()

function* listEntities(blocks: AcDbBlockTableRecord[]): Generator<AcDbEntity, undefined> {
  for (const block of blocks) yield* block.newIterator()
}

function* findEntities(database: AcDbDatabase, ids: string[]): Generator<AcDbEntity, undefined> {
  for (const id of ids) {
    const entity = database.getObjectById(id)
    if (entity instanceof AcDbEntity) yield entity
  }
}

function* takeChunks(entities: Iterable<AcDbEntity>): Generator<AcDbEntity[], undefined> {
  let chunk: AcDbEntity[] = []
  for (const entity of entities) {
    chunk.push(entity)
    if (chunk.length < OPEN_CHUNK_SIZE) continue
    yield chunk
    chunk = []
  }
  if (chunk.length > 0) yield chunk
}

function keepHiddenIds(database: AcDbDatabase, entities: AcDbEntity[]) {
  const display = AcApDocManager.instance.curView['_entityDisplay']
  const ids = hiddenIds.get(database) ?? new Map<string, string[]>()
  hiddenIds.set(database, ids)
  for (const entity of entities) {
    if (!entity.visibility || display.shouldConvert(entity)) continue
    const { layer, objectId } = entity
    const kept = ids.get(layer)
    if (kept) kept.push(objectId)
    else ids.set(layer, [objectId])
  }
}

// 엔진은 배치한 문자를 모아 두었다가 같은 문자가 또 나오면 베껴 씀. 모으는 한도가 글자의 자리는 세지 않아, 문자가 10만 개인 도면에서는 메모리 50MB가 될 때까지 쌓임. 모으는 곳이 스타일 관리자마다 하나라, 관리자를 새로 만들게 하면 버려짐
function dropTextLayouts() {
  AcTrMTextRenderer.getInstance().overrideStyleManager(AcApDocManager.instance.curView.renderer.styleManager)
}

// 객체를 조금씩 화면에 넘기고, 다 그린 뒤에 다음을 넘김. 엔진은 넘겨받은 객체를 모두 그릴 때까지 하나도 놓지 않아, 한꺼번에 넘기면 원본에서 새로 만든 객체가 모두 메모리에 쌓임
async function drawInChunks(
  database: AcDbDatabase,
  entities: Iterable<AcDbEntity>,
  onDraw?: (drawnCount: number) => Promise<void> | undefined,
): Promise<void> {
  const { curView } = AcApDocManager.instance
  const epoch = curView['_convertEpoch']
  // 다른 도면으로 넘어가면 엔진이 이 번호를 올림
  const isCurrent = () => curView['_convertEpoch'] === epoch
  let drawnCount = 0
  // 남은 객체가 0이 되면 엔진이 도면을 다 그린 것으로 알고, 그때마다 글자 묶음을 따로 만들고 블록의 그림을 지움. 마지막까지 하나가 남은 것으로 둠
  curView['_numOfEntitiesToProcess'] += 1
  try {
    for await (const chunk of takeChunks(entities)) {
      drawnCount += chunk.length
      keepHiddenIds(database, chunk)
      database.notifyEntityAppended(chunk)
      await curView['drainConvertQueue']()
      if (isCurrent()) await curView['waitUntilDeferredGeometryIdle']()
      if (!isCurrent()) return
      dropTextLayouts()
      await onDraw?.(drawnCount)
    }
  } finally {
    // 다른 도면으로 넘어갈 때는 엔진이 수를 0으로 되돌림
    if (isCurrent()) curView['decreaseNumOfEntitiesToProcess']()
  }
}

export async function drawLayouts(
  database: AcDbDatabase,
  startPercentage: { value: number },
  progress?: AcDbConversionProgressCallback,
): Promise<void> {
  const layouts = [...database.tables.blockTable.newIterator()].filter(
    (block) => block.isModelSapce || block.isPaperSapce,
  )
  const total = layouts.reduce((sum, block) => sum + block.newIterator().count, 0)
  const { value } = startPercentage
  hiddenIds.delete(database)
  await drawInChunks(database, listEntities(layouts), (drawnCount) =>
    progress?.(value + (drawnCount / total) * (100 - value), 'ENTITY', 'IN-PROGRESS'),
  )
}

// 켜진 레이어에서, 꺼져 있어 그리지 않고 넘어간 객체를 그림
export async function drawHiddenEntities(layers: string[]): Promise<void> {
  const { database } = AcApDocManager.instance.curDocument
  const ids = layers.flatMap((layer) => hiddenIds.get(database)?.get(layer) ?? [])
  if (ids.length === 0) return
  layers.forEach((layer) => hiddenIds.get(database)?.delete(layer))
  await drawInChunks(database, findEntities(database, ids))
}

// 엔진은 다시 그릴 때 블록마다 객체를 모두 배열로 만들고 모형 공간은 두 번 훑음
export function setupRedraw(): void {
  const processBlocks = AcDbRegenerator.prototype['processBlocks']
  const processEntities = AcDbRegenerator.prototype['processEntities']
  const convertMissingEntitiesOnLayer = AcTrView2d.prototype['convertMissingEntitiesOnLayer']

  AcDbRegenerator.prototype['processBlocks'] = function () {
    if (!hasLazyEntities(this['_database'])) processBlocks.call(this)
  }
  AcDbRegenerator.prototype['processEntities'] = function (source, target, chunkSize, startPercentage, progress) {
    return hasLazyEntities(target)
      ? drawLayouts(target, startPercentage, progress)
      : processEntities.call(this, source, target, chunkSize, startPercentage, progress)
  }
  // 엔진은 레이어 하나를 켜고 끌 때마다 도면의 객체를 모두 훑어 아직 그리지 않은 것을 찾음. 그때마다 객체를 새로 만들면 레이어 하나에 0.5초라, 여는 동안 적어 둔 것만 따로 그림(drawHiddenEntities)
  AcTrView2d.prototype['convertMissingEntitiesOnLayer'] = async function (this: AcTrView2d, layerName: string) {
    if (hasLazyEntities(AcApDocManager.instance.curDocument.database)) return
    await convertMissingEntitiesOnLayer.call(this, layerName)
  }
}
