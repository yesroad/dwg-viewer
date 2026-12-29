import { pointInPolygonPx } from '@mlightcad/cad-simple-viewer'
import {
  ACDB_SPATIAL_CLIP_USERDATA,
  acdbBuildSpatialClipUserData,
  AcDbBlockReference,
  type AcDbSpatialClipUserData,
  type AcGiEntity,
} from '@mlightcad/data-model'
import { AcTrBatchedGroup, AcTrGlyphEntity } from '@mlightcad/three-renderer'

type Point = { x: number; y: number }
type Clip = { points: Point[]; inverted?: boolean }
// 엔진에 딸려 온 three의 타입은 가져올 수 없어, 쓰는 값만 적은 모양
type Matrix = { elements: ArrayLike<number>; copy: (matrix: Matrix) => void }
type Block = {
  parent: Block | null
  children: Block[]
  userData: { spatialClip?: AcDbSpatialClipUserData }
  matrix: Matrix
  matrixWorld: Matrix
  updateWorldMatrix: (parents: boolean, children: boolean, isForced: boolean) => void
  add: (child: Block) => void
}
type CopyBlock = (this: AcTrBatchedGroup, block: Block) => Block

// 지금 그리는 문자가 든 블록들의 자르기 범위(도면 좌표)
let clips: Clip[] = []

function transform(elements: ArrayLike<number>, { x, y }: Point): Point {
  return {
    x: elements[0] * x + elements[4] * y + elements[12],
    y: elements[1] * x + elements[5] * y + elements[13],
  }
}

function listClips({ parent }: Block): Clip[] {
  if (!parent) return []
  const { spatialClip } = parent.userData
  if (!spatialClip) return listClips(parent)
  parent.updateWorldMatrix(true, false, true)
  const points = spatialClip.points.map((point) => transform(parent.matrixWorld.elements, point))
  return [{ points, inverted: spatialClip.inverted }, ...listClips(parent)]
}

// 엔진이 자르기 범위에 늘 더하는 테두리를 뺌. 테두리에는 레이어가 없어, 레이어별로 나눠 그리는 블록은 테두리에서 그리기가 멈추고 문자까지 빠지는 문제. CAD의 기본값(XCLIPFRAME 2)에서 인쇄되지 않는 선이라 PDF에도 필요 없음
function attachWithoutFrame(this: AcDbBlockReference, drawable: AcGiEntity | undefined): AcGiEntity | undefined {
  const clip = acdbBuildSpatialClipUserData(this)
  if (drawable && clip) drawable.userData = { ...drawable.userData, [ACDB_SPATIAL_CLIP_USERDATA]: clip }
  return drawable
}

// 엔진은 블록을 옮겨 담을 때 안에 든 블록의 자리와 자르기를 빼고 선만 꺼냄. 안의 블록이 엉뚱한 자리에 잘리지 않은 채 나오고, 문자가 들어 있으면 오류로 바깥 블록의 선까지 빠지는 문제
function keepInnerClips() {
  const copyBlock: CopyBlock = AcTrBatchedGroup.prototype['cloneEntityAsPlainShell']
  const copyWithInner: CopyBlock = function (block) {
    const { children } = block
    const inner = children.filter(({ userData }) => userData.spatialClip)
    block.children = children.filter(({ userData }) => !userData.spatialClip)
    const copied = copyBlock.call(this, block)
    block.children = children
    for (const child of inner) {
      const copiedChild = copyWithInner.call(this, child)
      // 엔진이 적는 것은 도면에서의 자리라, 바깥 블록에서의 자리로 바꿈
      copiedChild.matrix.copy(child.matrix)
      copied.add(copiedChild)
    }
    return copied
  }
  AcTrBatchedGroup.prototype['cloneEntityAsPlainShell'] = copyWithInner
}

// 엔진은 글자를 블록과 따로 모아 그리면서 자르기를 하지 않음
function clipTexts() {
  const attachRendered = AcTrGlyphEntity.prototype['attachRendered']
  AcTrGlyphEntity.prototype['attachRendered'] = function (this: Block, rendered) {
    clips = listClips(this)
    attachRendered.call(this, rendered)
  }
}

// 가운데가 잘려 나간 글자를 뺀 나머지. 행렬은 글자가 놓인 자리, 상자는 글자 하나의 범위
export function dropClipped<GlyphMatrix extends ArrayLike<number>>(
  matrices: readonly GlyphMatrix[],
  { min, max }: { min: Point; max: Point },
): readonly GlyphMatrix[] {
  if (clips.length === 0) return matrices
  const middle = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2 }
  return matrices.filter((matrix) => {
    const { x, y } = transform(matrix, middle)
    return clips.every(({ points, inverted = false }) => pointInPolygonPx(x, y, points) !== inverted)
  })
}

export function setupClippedBlocks(): void {
  AcDbBlockReference.prototype['attachSpatialClip'] = attachWithoutFrame
  keepInnerClips()
  clipTexts()
}
