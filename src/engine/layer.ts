import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { layerList } from './status'
import { waitUntilDrawn } from './view'

let objectCounts = new Map<string, number>()

// 블록 정의 속까지 세는 것은 블록에만 쓰인 레이어가 0개로 나와 빈 레이어로 보이기 때문
function countObjects(): Map<string, number> {
  const counts = new Map<string, number>()
  for (const block of AcApDocManager.instance.curDocument.database.tables.blockTable.newIterator()) {
    for (const { layer } of block.newIterator()) counts.set(layer, (counts.get(layer) ?? 0) + 1)
  }
  return counts
}

function publishLayers() {
  const layers = AcApDocManager.instance.curDocument.layerStore
    .getLayers()
    // AutoCAD가 안에서만 쓰고 제 목록에도 보여 주지 않는 레이어
    .filter(({ name }) => !name.startsWith('*'))
    .map(({ name, cssColor, isOn, isFrozen }) => ({
      name,
      color: cssColor,
      isOn: isOn && !isFrozen,
      objectCount: objectCounts.get(name) ?? 0,
    }))
    .toSorted((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }))
  layerList.set(layers)
}

export function startLayers(): void {
  objectCounts = countObjects()
  publishLayers()
}

export async function switchLayers(names: string[], isOn: boolean): Promise<void> {
  const { layerStore } = AcApDocManager.instance.curDocument
  // layerStore의 함수로 끄면 엔진이 현재 레이어를 바꾸면서 꺼 둔 다른 레이어를 켜는 문제
  const service = layerStore.getLayerService()
  const targets = new Set(names)
  for (const layer of layerStore.getLayers()) {
    if (!targets.has(layer.name)) continue
    if (layer.isOn !== isOn) service.setLayerOn(layer.name, isOn)
    // 동결된 레이어는 켜기만 해서는 보이지 않음
    if (isOn && layer.isFrozen) service.setLayerFrozen(layer.name, false)
  }
  publishLayers()
  // 꺼진 채 열린 레이어의 객체는 켤 때 비로소 그려짐
  if (isOn) await waitUntilDrawn()
}
