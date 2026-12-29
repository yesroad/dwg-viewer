import { AcTrGlyphEntity, AcTrMTextColorUtil, type AcTrMTextEntityTraits } from '@mlightcad/three-renderer'

// 엔진에 딸려 온 three의 타입은 가져올 수 없어, 쓰는 값만 적은 모양
type Owner = { layerName?: string; parent: Owner | null }
type Traits = AcTrMTextEntityTraits & { isColorByLayer?: boolean }

// 문자에서 바깥 블록으로 올라가며 처음 만나는, 0이 아닌 레이어
function findLayer({ layerName, parent }: Owner): string | undefined {
  if (layerName && layerName !== '0') return layerName
  return parent ? findLayer(parent) : undefined
}

// 처음부터 그 레이어에 그린 문자처럼 바꿈
function inheritLayer(text: AcTrGlyphEntity & Owner) {
  const { layer, isColorByLayer }: Traits = text['_entityTraits']
  // 지시선의 문자처럼 레이어 이름이 비어 있는 것은 색을 정할 때 쓴 레이어
  text.layerName ||= layer
  const inherited = findLayer(text)
  if (!inherited || inherited === layer) return
  text.layerName = inherited
  const { database, styleManager } = text.renderContext
  const color = database?.tables.layerTable.getAt(inherited)?.color
  const traits = { ...text['traitsForClone'](), layer: inherited, ...(isColorByLayer && color && { color }) }
  text['_entityTraits'] = AcTrMTextColorUtil.snapshotEntityTraits(traits)
  text['_colorSettings'] = AcTrMTextColorUtil.buildColorSettingsFromTraits(
    traits,
    styleManager.currentBackgroundColor,
    color,
  )
}

// 블록, 치수, 지시선 안에 0 레이어로 그린 것은 그 블록, 치수, 지시선의 레이어를 따르는 것이 CAD의 규칙. 엔진은 선만 따르게 하고 문자는 0 레이어로 그려, 치수의 레이어를 꺼도 치수 문자가 남고 색도 다른 문제
export function setupTextLayers(): void {
  const { snapshotEntityTraits } = AcTrMTextColorUtil
  const { asyncDraw } = AcTrGlyphEntity.prototype

  // 색이 ByLayer였는지를 엔진이 버리는 값에서 남겨 둠. 색은 이미 0 레이어의 색으로 바뀌어 있어 구분할 수 없기 때문
  AcTrMTextColorUtil.snapshotEntityTraits = (traits) => {
    const kept: Traits = {
      ...snapshotEntityTraits.call(AcTrMTextColorUtil, traits),
      isColorByLayer: traits.isColorByLayer,
    }
    return kept
  }
  AcTrGlyphEntity.prototype.asyncDraw = function (this: AcTrGlyphEntity & Owner) {
    inheritLayer(this)
    return asyncDraw.call(this)
  }
}
