import { AcTrMeshGlyphWorldBatch, AcTrMTextRenderer, AcTrRenderer } from '@mlightcad/three-renderer'
import { MIN_TEXT_PIXELS } from '@/constants/limits'

// 엔진에 딸려 온 three의 타입은 가져올 수 없어, 쓰는 값만 적은 모양
type Sphere = { clone: () => Sphere }
type TextMesh = {
  visible: boolean
  frustumCulled: boolean
  boundingBox?: { getBoundingSphere: (target: Sphere) => Sphere }
  boundingSphere: Sphere | null
  geometry: { boundingSphere: Sphere | null; computeBoundingSphere: () => void }
}
type Bucket = {
  geometry: { uuid: string }
  material: { uuid: string }
  layerName: string
  ownerId: string
  matrices: ArrayLike<number>[]
  objectIds: string[]
  sourceIds: (string | undefined)[]
}
type ClearPending = (this: AcTrMeshGlyphWorldBatch, objectId: string, sourceId?: string) => boolean
type State = {
  // 아직 화면에 올리지 않은 문자의 객체와 그린 쪽
  objects: Set<string>
  sources: Set<string | undefined>
  // 화면에 올린 문자 묶음과 그 안에서 가장 큰 문자 높이(도면 단위)
  texts: { mesh: TextMesh; height: number }[]
}

// 엔진이 글자를 나눠 묶는 칸의 한 변(도면 단위)
const CELL_SIZE = 4096

// 엔진이 도면을 열 때마다 문자 묶음을 새로 만들기 때문에 묶음마다 따로 두는 값
const states = new WeakMap<AcTrMeshGlyphWorldBatch, State>()
// three의 Sphere를 새로 만들 수 없어, 처음 얻은 것을 복사해 쓰는 본
let sphere: Sphere | undefined
let isEveryTextDrawn = false

function getState(batch: AcTrMeshGlyphWorldBatch): State {
  const found = states.get(batch)
  if (found) return found
  const state: State = { objects: new Set(), sources: new Set(), texts: [] }
  states.set(batch, state)
  return state
}

// 문자 하나의 자리와 크기를 담은 4x4 행렬에서 세로 축의 길이가 문자 높이
function getHeight(matrix: ArrayLike<number>): number {
  return Math.hypot(matrix[4], matrix[5], matrix[6])
}

function getMaxHeight({ matrices }: Bucket): number {
  return matrices.reduce((height, matrix) => Math.max(height, getHeight(matrix)), 0)
}

// 엔진은 같은 글자도 칸마다 따로 묶는데, mm로 그린 도면에서는 칸이 문자 몇 개 크기라 묶음이 글자 수의 3분의 1에 이름. 글자가 35만 자인 도면은 묶음이 10만 개가 되고, 묶음마다 딸린 값만으로 메모리 수백 MB를 써 휴대폰에서 탭이 꺼지는 문제. 화면에 올리기 직전에 칸을 문자 높이에 맞춰 넓혀 묶음을 합침.
// 칸을 문자 높이의 4096배까지만 넓히는 것은, 묶음 안의 글자 자리가 32비트 실수라 칸이 넓을수록 크게 확대했을 때 글자가 어긋나기 때문
function mergeCells(buckets: Map<string, Bucket>) {
  const merged = new Map<string, Bucket>()
  for (const [key, bucket] of buckets) {
    const { geometry, material, layerName, ownerId, matrices, objectIds, sourceIds } = bucket
    if (matrices.length === 0) {
      merged.set(key, bucket)
      continue
    }
    const height = matrices.reduce((minimum, matrix) => Math.min(minimum, getHeight(matrix)), Infinity)
    const size = CELL_SIZE * 2 ** Math.max(0, Math.floor(Math.log2(height)))
    const [first] = matrices
    const cell = [
      geometry.uuid,
      material.uuid,
      layerName,
      ownerId,
      size,
      Math.floor(first[12] / size),
      Math.floor(first[13] / size),
    ]
    const mergedKey = cell.join('\0')
    const found = merged.get(mergedKey)
    if (!found) {
      merged.set(mergedKey, bucket)
      continue
    }
    // 수만 개를 한꺼번에 펼쳐 넣으면 인자 수 한도를 넘을 수 있어 하나씩 옮김
    matrices.forEach((matrix, index) => {
      found.matrices.push(matrix)
      found.objectIds.push(objectIds[index])
      found.sourceIds.push(sourceIds[index])
    })
  }
  buckets.clear()
  merged.forEach((bucket, key) => buckets.set(key, bucket))
}

// 엔진은 문자를 하나 붙일 때마다 같은 문자의 앞선 것을 지우려고, 아직 화면에 올리지 않은 문자 전체를 훑음. 다 그릴 때까지 올리지 않고 쌓아 두므로 문자가 많을수록 제곱으로 느려져, 치수가 수만 개인 도면은 몇 분이 지나도 열리지 않는 문제. 쌓아 둔 적이 없는 문자는 훑지 않고 넘김
function skipScanWithoutPending() {
  const { enqueue } = AcTrMeshGlyphWorldBatch.prototype
  const clearPending: ClearPending = AcTrMeshGlyphWorldBatch.prototype['clearPending']

  AcTrMeshGlyphWorldBatch.prototype.enqueue = function (...args) {
    const [matrices, geometry, , { objectId, sourceId }] = args
    if (matrices.length > 0 && geometry) {
      const { objects, sources } = getState(this)
      objects.add(objectId)
      sources.add(sourceId)
    }
    enqueue.apply(this, args)
  }
  AcTrMeshGlyphWorldBatch.prototype['clearPending'] = function (objectId: string, sourceId?: string) {
    const { objects, sources } = getState(this)
    const isPending = sourceId === undefined ? objects.has(objectId) : sources.has(sourceId)
    return isPending && clearPending.call(this, objectId, sourceId)
  }
}

// 엔진은 문자 묶음을 화면 밖에 있어도 그리게 해 둠. 묶음이 차지하는 범위를 알려 주고 보이지 않는 묶음을 three가 걸러 내게 함.
// 범위를 three가 재게 두지 않는 것은 엔진이 크기를 0으로 바꿔 숨겨 둔 문자를 뺀 범위가 나오기 때문
function cullOutOfView(mesh: TextMesh) {
  if (!mesh.boundingBox) return
  if (!sphere) {
    mesh.geometry.computeBoundingSphere()
    sphere = mesh.geometry.boundingSphere ?? undefined
  }
  if (!sphere) return
  mesh.boundingSphere = mesh.boundingBox.getBoundingSphere(sphere.clone())
  mesh.frustumCulled = true
}

function trackOnFlush() {
  const { flush } = AcTrMeshGlyphWorldBatch.prototype

  AcTrMeshGlyphWorldBatch.prototype.flush = function (...args) {
    const state = getState(this)
    const meshes: Set<TextMesh> = this['_liveMeshes']
    const buckets: Map<string, Bucket> = this['_buckets']
    mergeCells(buckets)
    // 화면에 올리면서 엔진이 숨긴 문자의 크기를 0으로 바꾸므로, 올리기 전의 값으로 잼
    const heights = [...buckets.values()].filter(({ matrices }) => matrices.length > 0).map(getMaxHeight)
    const count = meshes.size
    const root = flush.apply(this, args)
    state.objects.clear()
    state.sources.clear()
    if (heights.length === 0) return root

    const added = [...meshes].slice(count)
    state.texts = state.texts.filter(({ mesh }) => meshes.has(mesh))
    // 엔진이 묶음마다 하나씩 차례로 만든다는 데 기댄 짝짓기. 수가 다르면 엔진이 달라진 것이므로 거르지 않고 둠
    if (added.length !== heights.length) return root
    added.forEach((mesh, index) => {
      cullOutOfView(mesh)
      state.texts.push({ mesh, height: heights[index] })
    })
    return root
  }
}

// 화면에서 점 하나보다 작은 문자는 그리지 않음. 엔진은 문자를 자리와 모양별로 나눠 묶는데, 문자가 수십만 자인 도면은 전체가 보이는 배율에서 이 묶음만 10만 번 그려 화면을 움직일 때마다 멈칫거리는 문제.
// 배치의 뷰포트와 돋보기도 같은 함수로 그리므로, 그릴 때마다 그 카메라의 배율로 다시 정함
function cullTooSmall() {
  const { render } = AcTrRenderer.prototype

  AcTrRenderer.prototype.render = function (scene, camera) {
    const state = states.get(AcTrMTextRenderer.getInstance()['_meshGlyphBatch'])
    if (state) {
      // 엔진의 카메라 배율은 도면 길이 1이 화면에서 차지하는 px 수
      const minimum = isEveryTextDrawn ? 0 : MIN_TEXT_PIXELS / camera.zoom
      for (const { mesh, height } of state.texts) mesh.visible = height >= minimum
    }
    return render.call(this, scene, camera)
  }
}

// 켜 둔 동안은 작은 문자도 모두 그림
export function drawEveryText(isOn: boolean): void {
  isEveryTextDrawn = isOn
}

export function setupTextBatch(): void {
  skipScanWithoutPending()
  trackOnFlush()
  cullTooSmall()
}
