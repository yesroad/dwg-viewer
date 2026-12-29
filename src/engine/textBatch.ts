import { AcTrMeshGlyphWorldBatch, AcTrMTextRenderer, AcTrRenderer } from '@mlightcad/three-renderer'
import { MIN_TEXT_PIXELS } from '@/constants/limits'
import type { Box as FlatBox } from '@/types/engine'
import { dropClipped } from './clippedBlocks'
import { addGlyphs, type GlyphGroup, type Material, MATRIX_SIZE } from './glyphGroups'

// 엔진에 딸려 온 three의 타입은 가져올 수 없어, 쓰는 값만 적은 모양
type Point = { x: number; y: number }
type Sphere = { clone: () => Sphere }
type Matrix = { clone: () => Matrix }
type Box = FlatBox & {
  clone: () => Box
  union: (box: Box) => Box
  applyMatrix4: (matrix: Matrix) => Box
  translate: (offset: Point) => Box
  getBoundingSphere: (target: Sphere) => Sphere
}
type Parent = { visible: boolean; parent: Parent | null }
type TextMesh = Parent & {
  count: number
  position: Point
  matrix: Matrix
  instanceMatrix: { array: Float32Array; count: number }
  geometry: { boundingBox: Box; boundingSphere: Sphere | null; computeBoundingSphere: () => void }
  boundingBox: Box
  boundingSphere: Sphere | null
  frustumCulled: boolean
  computeBoundingBox: () => void
  getMatrixAt: (index: number, target: Matrix) => void
}
type Bucket = Omit<GlyphGroup, 'origin' | 'height' | 'matrices'> & { matrices: number[][]; sourceIds: undefined[] }
type SyncCompareMaterials = (this: AcTrMeshGlyphWorldBatch) => void
type State = {
  // 아직 화면에 올리지 않은 글자 묶음
  waiting: Map<string, GlyphGroup>
  // 화면에 올린 글자 묶음
  shown: { mesh: TextMesh; height: number; objectIds: string[] }[]
}

// 엔진이 도면을 열 때마다 문자 묶음을 새로 만들기 때문에 묶음마다 따로 두는 값
const states = new WeakMap<AcTrMeshGlyphWorldBatch, State>()
// three의 Sphere를 새로 만들 수 없어, 처음 얻은 것을 복사해 쓰는 본
let sphere: Sphere | undefined
let isEveryTextDrawn = false

function getState(batch: AcTrMeshGlyphWorldBatch): State {
  const found = states.get(batch)
  if (found) return found
  const state: State = { waiting: new Map(), shown: [] }
  states.set(batch, state)
  return state
}

function listShown(): State['shown'] {
  return getState(AcTrMTextRenderer.getInstance()['_meshGlyphBatch']).shown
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

// 엔진은 글자마다 64비트 행렬, 고르기용 상자, 객체를 찾는 자리를 두고, 같은 글자도 4096 크기의 칸마다 따로 묶음. mm로 그린 도면에서는 칸이 문자 몇 개 크기라, 글자가 35만 자인 도면은 이 값들로만 메모리 300MB를 써 휴대폰에서 탭이 꺼지는 문제. 자리를 바로 32비트로 적어 넓은 칸으로 묶고 나머지는 두지 않음
function gatherGlyphs() {
  AcTrMeshGlyphWorldBatch.prototype.enqueue = function (matrices, geometry, material, meta) {
    const { objectId, layerName, ownerId = '', visible } = meta
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    // 상자가 빈 글자는 공백
    if (visible === false || geometry.boundingBox.isEmpty()) return
    const shown = dropClipped(matrices, geometry.boundingBox)
    addGlyphs(getState(this).waiting, shown, { geometry, material, layerName, ownerId }, objectId)
    // 이 수가 0이면 엔진이 글자를 올린 뒤에 화면을 다시 그리지 않음
    this['_placementCount'] += shown.length
  }
}

// 기준점에 글자 하나만 놓인 묶음. 엔진이 만든 뒤에 fillMesh에서 채움
function createBucket({ geometry, material, layerName, ownerId, origin }: GlyphGroup): Bucket {
  const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...origin, 1]
  return { geometry, material, layerName, ownerId, matrices: [matrix], objectIds: [''], sourceIds: [undefined] }
}

function fillMesh(mesh: TextMesh, { matrices, objectIds }: GlyphGroup) {
  const count = objectIds.length
  mesh.count = count
  Object.assign(mesh.instanceMatrix, { array: matrices.slice(0, count * MATRIX_SIZE), count })
  mesh.computeBoundingBox()
  // 엔진은 화면 밖의 묶음도 그리게 해 둠. 묶음의 범위를 알려 주고 three가 거르게 함
  if (!sphere) mesh.geometry.computeBoundingSphere()
  sphere ??= mesh.geometry.boundingSphere ?? undefined
  mesh.boundingSphere = sphere ? mesh.boundingBox.getBoundingSphere(sphere.clone()) : null
  mesh.frustumCulled = true
}

function showGlyphs() {
  const { flush } = AcTrMeshGlyphWorldBatch.prototype
  const syncCompareMaterials: SyncCompareMaterials = AcTrMeshGlyphWorldBatch.prototype['syncCompareMaterials']

  AcTrMeshGlyphWorldBatch.prototype.flush = function (...args) {
    const { waiting, shown } = getState(this)
    const buckets: Map<string, Bucket> = this['_buckets']
    const meshes: Set<TextMesh> = this['_liveMeshes']
    const groups = [...waiting.values()]
    const shownCount = meshes.size
    waiting.clear()
    groups.forEach((group, index) => buckets.set(String(index), createBucket(group)))
    const root = shareClones(
      groups.map(({ material }) => material),
      () => flush.apply(this, args),
    )
    // 엔진이 묶음마다 하나씩 차례로 만든 것
    const added = [...meshes].slice(shownCount)
    added.forEach((mesh, index) => {
      const { height, objectIds } = groups[index]
      fillMesh(mesh, groups[index])
      shown.push({ mesh, height, objectIds })
    })
    this['_slotsByObjectId'].clear()
    this['_worldPickBoxByObjectId'].clear()
    return root
  }
  // 흑백으로 볼 때 엔진이 묶음마다 머티리얼을 한 번 더 복제함
  AcTrMeshGlyphWorldBatch.prototype['syncCompareMaterials'] = function () {
    const originals: Map<unknown, Material> = this['_originalMaterials']
    shareClones(originals.values(), () => syncCompareMaterials.call(this))
  }
}

// 화면에서 점 하나보다 작은 문자는 그리지 않음. 문자가 수십만 자인 도면은 전체가 보이는 배율에서도 글자 묶음을 모두 그려, 화면을 움직일 때마다 멈칫거리는 문제.
// 배치의 뷰포트와 돋보기도 같은 함수로 그리므로, 그릴 때마다 그 카메라의 배율로 다시 정함
function cullTooSmall() {
  const { render } = AcTrRenderer.prototype

  AcTrRenderer.prototype.render = function (scene, camera) {
    // 엔진의 카메라 배율은 도면 길이 1이 화면에서 차지하는 px 수
    const minimum = isEveryTextDrawn ? 0 : MIN_TEXT_PIXELS / camera.zoom
    for (const { mesh, height } of listShown()) mesh.visible = height >= minimum
    return render.call(this, scene, camera)
  }
}

// 켜 둔 동안은 작은 문자도 모두 그림
export function drawEveryText(isOn: boolean): void {
  isEveryTextDrawn = isOn
}

function isShown(parent: Parent | null): boolean {
  return !parent || (parent.visible && isShown(parent.parent))
}

// 지금 배치의 켜진 레이어에 그린 문자의 범위
export function listTextBoxes(): FlatBox[] {
  return listShown()
    .filter(({ mesh }) => isShown(mesh.parent))
    .map(({ mesh }) => mesh.boundingBox.clone().translate(mesh.position))
}

// 객체 하나의 문자를 그린 범위
export function findTextBox(objectId: string): FlatBox | undefined {
  const boxes: Box[] = []
  for (const { mesh, objectIds } of listShown()) {
    objectIds.forEach((id, index) => {
      if (id !== objectId) return
      const matrix = mesh.matrix.clone()
      mesh.getMatrixAt(index, matrix)
      boxes.push(mesh.geometry.boundingBox.clone().applyMatrix4(matrix).translate(mesh.position))
    })
  }
  return boxes.length > 0 ? boxes.reduce((union, box) => union.union(box)) : undefined
}

export function setupTextBatch(): void {
  gatherGlyphs()
  showGlyphs()
  cullTooSmall()
}
