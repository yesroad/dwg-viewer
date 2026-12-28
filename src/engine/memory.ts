import { AcTrScene } from '@mlightcad/cad-simple-viewer'
import { type AcDbDatabase, AcDbDxfCode, AcDbObject } from '@mlightcad/data-model'
import { AcTrMeshGlyphWorldBatch } from '@mlightcad/three-renderer'

// 엔진에 딸려 온 three와 DWG 파서의 타입은 가져올 수 없어, 쓰는 값만 적은 모양
type Material = { clone: () => Material }
type Box = { union: (box: Box) => Box }
type Slot = { worldPickBox?: Box; sourceId?: string }
type Bucket = { material: Material; matrices: unknown[]; objectIds: string[] }
type ParsedObject = { type: string; layer: string }
type ParsedBlock<T extends ParsedObject> = { name: string; entities: T[] }
type SyncCompareMaterials = (this: AcTrMeshGlyphWorldBatch) => void

// 엔진이 이름으로 찾아 읽는 xdata의 앱
const READ_XDATA_APPS = new Set([
  'ACAD',
  'AcadAnnotative',
  'AcDbBlockRepBTag',
  'HATCHBACKGROUNDCOLOR',
  'MLIGHT_VIEW_LAYER_SNAP',
])
// 치수마다 딸린 익명 블록의 이름 접두사
const DIMENSION_BLOCK_PREFIX = '*D'

// 도면 자료에서 뺀 점의 수(레이어별). 레이어 목록의 객체 수에 다시 더하는 값.
// 읽는 도중에 닫은 도면도 엔진이 끝까지 읽으므로, 다음에 연 도면의 수와 섞이지 않게 도면마다 따로 둠
const droppedPointCounts = new WeakMap<AcDbDatabase, Map<string, number>>()

// 치수마다 딸린 익명 블록에는 치수가 재는 자리를 적어 둔 점(정의점)이 들어 있음. 인쇄하지 않는 레이어(Defpoints)에 놓여 엔진이 그리지 않는데도 도면 자료에는 객체로 남아, 치수가 수만 개인 도면에서 점 23만 개가 메모리 100MB를 차지하는 문제. 그리지 않는 점은 도면 자료로 바꾸기 전에 뺌
export function dropUndrawnDimensionPoints<T extends ParsedObject>(
  blocks: ParsedBlock<T>[],
  database: AcDbDatabase,
): void {
  const counts = new Map<string, number>()
  for (const block of blocks) {
    if (!block.name.startsWith(DIMENSION_BLOCK_PREFIX)) continue
    block.entities = block.entities.filter(({ type, layer }) => {
      if (type !== 'POINT' || database.isLayerDrawable(layer)) return true
      counts.set(layer, (counts.get(layer) ?? 0) + 1)
      return false
    })
  }
  droppedPointCounts.set(database, counts)
}

export function getDroppedPointCounts(database: AcDbDatabase): ReadonlyMap<string, number> | undefined {
  return droppedPointCounts.get(database)
}

// 엔진은 DWG의 객체마다 붙은 xdata(다른 프로그램이 적어 둔 자료)를 모두 도면 자료로 옮김. 엔진이 읽는 것은 위에 적은 앱의 것뿐이고 나머지는 도면을 저장할 때만 쓰이는데, 객체가 100만 개인 도면에서는 메모리 수십 MB
function skipUnreadXData() {
  const { setImportedXData } = AcDbObject.prototype

  AcDbObject.prototype.setImportedXData = function (values) {
    // 앱 이름이 나오면 다음 앱 이름 앞까지가 그 앱의 자료
    let isRead = false
    const kept = [...values].filter(({ code, value }) => {
      if (code === AcDbDxfCode.ExtendedDataRegAppName) isRead = READ_XDATA_APPS.has(String(value))
      return isRead
    })
    if (kept.length > 0) setImportedXData.call(this, kept)
  }
}

// 엔진은 객체를 그릴 때마다 그 객체의 3D 상자를 따로 적어 둠. 읽는 곳은 모형을 입체로 돌려 볼 때의 고르기뿐이고, 이 앱은 평면으로만 봄
function skipBoxRecords() {
  const { addEmptyLayout } = AcTrScene.prototype

  AcTrScene.prototype.addEmptyLayout = function (ownerId) {
    const layout = addEmptyLayout.call(this, ownerId)
    layout['rememberEntityBox3d'] = () => {}
    return layout
  }
}

// 돌리는 동안 같은 머티리얼의 복제는 하나만 만들어 같이 씀. 엔진이 복제하는 방법을 따로 정해 둔 머티리얼(해치 무늬)은 그대로 둠
function shareClones<Result>(materials: Iterable<Material>, run: () => Result): Result {
  const sources = [...new Set(materials)].filter((material) => !Object.hasOwn(material, 'clone'))
  for (const source of sources) {
    const { clone } = source
    let shared: Material | undefined
    source.clone = () => {
      shared ??= clone.call(source)
      return shared
    }
  }
  try {
    return run()
  } finally {
    for (const source of sources) Reflect.deleteProperty(source, 'clone')
  }
}

// 같은 문자에서 나온 글자는 고르기용 상자 하나를 같이 씀
function mergePickBoxes(slots: Slot[]) {
  const boxes = new Map<string | undefined, Box>()
  for (const slot of slots) {
    const { worldPickBox, sourceId } = slot
    if (!worldPickBox) continue
    const merged = boxes.get(sourceId)
    if (!merged) {
      boxes.set(sourceId, worldPickBox)
      continue
    }
    if (merged === worldPickBox) continue
    merged.union(worldPickBox)
    slot.worldPickBox = merged
  }
}

// 엔진은 글자 묶음마다 머티리얼을 복제하고(흑백으로 볼 때는 한 번 더), 글자마다 고르기용 상자를 둠. 글자가 35만 자인 도면은 복제 2만 개에 three가 복제마다 따로 두는 값, 상자 35만 개가 메모리 100MB를 차지하는 문제. 한 번에 올리는 묶음은 복제를 같이 쓰고, 상자는 문자마다 하나로 합침.
// 상자를 합치면 문자의 글자 사이와 줄 사이, 기울어진 문자는 문자를 둘러싼 사각형 전체에서 그 문자가 집힘
function shareGlyphValues() {
  const { flush } = AcTrMeshGlyphWorldBatch.prototype
  const syncCompareMaterials: SyncCompareMaterials = AcTrMeshGlyphWorldBatch.prototype['syncCompareMaterials']

  AcTrMeshGlyphWorldBatch.prototype.flush = function (...args) {
    const buckets: Map<string, Bucket> = this['_buckets']
    const slots: Map<string, Slot[]> = this['_slotsByObjectId']
    // 화면에 올리고 나면 엔진이 묶음을 비우므로 그 전에 적어 둠
    const materials = new Set<Material>()
    const objectIds = new Set<string>()
    for (const bucket of buckets.values()) {
      if (bucket.matrices.length === 0) continue
      materials.add(bucket.material)
      for (const objectId of bucket.objectIds) objectIds.add(objectId)
    }
    const root = shareClones(materials, () => flush.apply(this, args))
    for (const objectId of objectIds) {
      const found = slots.get(objectId)
      if (found) mergePickBoxes(found)
    }
    return root
  }
  AcTrMeshGlyphWorldBatch.prototype['syncCompareMaterials'] = function () {
    const originals: Map<unknown, Material> = this['_originalMaterials']
    shareClones(originals.values(), () => syncCompareMaterials.call(this))
  }
}

// 큰 도면이 휴대폰 브라우저의 JS 힙 한도를 넘지 않게, 보기만 하는 앱에서 쓰이지 않는 값을 엔진이 만들지 않게 함
export function setupMemory(): void {
  skipUnreadXData()
  skipBoxRecords()
  shareGlyphValues()
}
