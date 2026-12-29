import { AcApOpenFileProfiler, AcTrScene, AcTrView2d } from '@mlightcad/cad-simple-viewer'
import { type AcDbDatabase, AcDbDxfCode, AcDbObject } from '@mlightcad/data-model'
import { PickIndex } from './pickIndex'

// 엔진에 딸려 온 DWG 파서의 타입은 가져올 수 없어, 쓰는 값만 적은 모양
type ParsedObject = { type: string; layer: string }
type ParsedBlock<T extends ParsedObject> = { name: string; entities: T[] }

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
export function isUndrawnDimensionPoint(blockName: string, layer: string, database: AcDbDatabase): boolean {
  return blockName.startsWith(DIMENSION_BLOCK_PREFIX) && !database.isLayerDrawable(layer)
}

export function dropUndrawnDimensionPoints<T extends ParsedObject>(
  blocks: ParsedBlock<T>[],
  database: AcDbDatabase,
): void {
  const counts = new Map<string, number>()
  for (const block of blocks) {
    block.entities = block.entities.filter(({ type, layer }) => {
      if (type !== 'POINT' || !isUndrawnDimensionPoint(block.name, layer, database)) return true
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

function slimLayouts() {
  const { addEmptyLayout } = AcTrScene.prototype

  AcTrScene.prototype.addEmptyLayout = function (ownerId) {
    // 이미 있는 배치를 다시 부르면 엔진은 있던 것을 그대로 돌려줌
    const isNew = !this['_layouts'].has(ownerId)
    const layout = addEmptyLayout.call(this, ownerId)
    if (!isNew) return layout
    // 엔진은 객체를 그릴 때마다 그 객체의 3D 상자를 따로 적어 둠. 읽는 곳은 모형을 입체로 돌려 볼 때의 고르기뿐이고, 이 앱은 평면으로만 봄
    layout['rememberEntityBox3d'] = () => {}
    layout['_spatialIndex'] = new PickIndex()
    return layout
  }
}

// 엔진은 도면을 열 때마다 걸린 시간을 재고, 그린 블록의 이름을 모두 적어 둠. 콘솔 명령으로만 보는 기록
function skipOpenProfile() {
  AcApOpenFileProfiler.prototype.begin = () => {}
}

// 엔진은 객체를 그리기 전에 이미 그린 것인지 보려고 레이어 전체를 두 번씩 훑음. 레이어가 1,000개이고 객체가 28만 개인 도면은 이 일만으로 메모리 14GB를 만들었다 버림. 엔진이 그리기로 하고 이름을 적어 둔 적이 없는 객체는 훑지 않음
function skipLayerScan() {
  const { hasEntity } = AcTrView2d.prototype

  AcTrView2d.prototype.hasEntity = function (objectId) {
    return this['_claimedConvertObjectIds'].has(objectId) && hasEntity.call(this, objectId)
  }
}

// 큰 도면이 휴대폰 브라우저의 JS 힙 한도를 넘지 않게, 보기만 하는 앱에서 쓰이지 않는 값을 엔진이 만들지 않게 함
export function setupMemory(): void {
  skipOpenProfile()
  skipUnreadXData()
  skipLayerScan()
  slimLayouts()
}
