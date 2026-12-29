import { AcApDocManager, AcEdCorsorType, acgiIsLightBackground } from '@mlightcad/cad-simple-viewer'
import { AcGeBox2d } from '@mlightcad/data-model'
import { AcTrLineMaterialManager, AcTrRenderer } from '@mlightcad/three-renderer'
import { DRAW_TIMEOUT_MS, WIDE_DRAWING_RATIO } from '@/constants/limits'
import { keepMarkups, restoreMarkups } from './markup'
import { keepMeasurement, restoreMeasurement } from './measure'
import { background, isFitted, markFitted } from './status'
import { listTextBoxes } from './textBatch'

// 엔진에 딸려 온 three의 타입은 가져올 수 없어, 쓰는 값만 적은 모양
type SceneObject = {
  geometry?: { dispose: () => void }
  material?: { uniforms?: Record<string, unknown> }
}

function listUniforms(): Record<string, unknown>[] {
  const list: Record<string, unknown>[] = []
  AcApDocManager.instance.curView.internalScene.traverse(({ material }: SceneObject) => {
    if (material?.uniforms) list.push(material.uniforms)
  })
  return list
}

// 엔진이 재질을 복사하면서 점선과 해치의 배율이 그 순간의 값으로 굳기 때문. 화면 배율을 따라 바뀌는 값으로 다시 잇지 않으면 확대해도 점선과 중심선이 실선으로 보이고, 크게 그린 그림에서 해치가 메워지는 문제. 흑백도 재질을 복사하므로 흑백을 입힌 뒤에 부름
export function relinkPatternZoom(): void {
  for (const uniforms of listUniforms()) {
    if ('u_cameraZoom' in uniforms) uniforms.u_cameraZoom = AcTrLineMaterialManager.CameraZoomUniform
  }
  AcApDocManager.instance.curView.isDirty = true
}

// 엔진이 새로 그린 선에는 흑백을 적용하지 않아, 흑백인 채로 배치를 바꾸면 선에 색이 남는 문제
function reapplyReadingMode() {
  const { curView } = AcApDocManager.instance
  if (!curView.readingModeEnabled) return
  curView.setReadingMode(false)
  curView.setReadingMode(true)
}

function publishBackground() {
  const { backgroundColor, readingModeEnabled } = AcApDocManager.instance.curView
  if (readingModeEnabled) background.set('mono')
  else background.set(acgiIsLightBackground(backgroundColor) ? 'light' : 'dark')
}

export function hasGradientHatch(): boolean {
  return listUniforms().some((uniforms) => 'u_startColor' in uniforms)
}

// 글자 묶음을 하나 지울 때마다 three가 그려 둔 도형 전체를 훑고, 엔진이 일부 도형을 지우지 않고 남기기 때문. 도형부터 비우지 않으면 도면을 이어 열거나 배치를 오갈수록 느려지는 문제
export function releaseGeometries(): void {
  AcApDocManager.instance.curView.internalScene.traverse(({ geometry }: SceneObject) => geometry?.dispose())
}

export async function waitUntilDrawn(): Promise<void> {
  const { curView } = AcApDocManager.instance
  const isDrawn = await curView.waitUntilIdle(DRAW_TIMEOUT_MS)
  if (!isDrawn) throw new Error(`도면을 ${DRAW_TIMEOUT_MS / 60_000}분 안에 다 그리지 못했어요.`)
  reapplyReadingMode()
  relinkPatternZoom()
  publishBackground()
  // 도면을 열거나 배치를 바꿀 때마다 커서가 화살표로 돌아가는 문제. 점을 받는 중이면 엔진의 십자선을 그대로 둠
  if (!curView.editor.isActive) curView.setCursor(AcEdCorsorType.Grab)
  // 처리가 끝난 객체가 화면에 나오는 다음 프레임까지 대기
  await new Promise(requestAnimationFrame)
}

let isPaintingPaused = false
let paintingFrame = 0

// 엔진은 도면을 읽는 동안에도 4초마다, 다 읽은 뒤에도 몇 번 더 전체를 그림. 진행 화면에 가려 보이지 않는데도, 큰 도면을 GPU가 느린 휴대폰에서 열면 이 일에 시간의 절반을 쓰는 문제
export function skipPausedPaints(): void {
  const { render, clear, clearDepth } = AcTrRenderer.prototype
  AcTrRenderer.prototype.render = function (scene, camera) {
    return !isPaintingPaused && render.call(this, scene, camera)
  }
  // 엔진은 그리기 전에 화면부터 지움. 남겨 둔 도면의 그림까지 지워지는 것 방지
  AcTrRenderer.prototype.clear = function () {
    if (!isPaintingPaused) clear.call(this)
  }
  AcTrRenderer.prototype.clearDepth = function () {
    if (!isPaintingPaused) clearDepth.call(this)
  }
}

export function pausePainting(): void {
  cancelAnimationFrame(paintingFrame)
  isPaintingPaused = true
}

export function resumePainting(): void {
  isPaintingPaused = false
  AcApDocManager.instance.curView.isDirty = true
}

// 남아 있던 그림이 먼저 보이도록 한 프레임 뒤에 다시 그림. 바로 그리면 큰 도면은 다 그릴 때까지 화면이 비어 있음
export function resumePaintingAfterFrame(): void {
  paintingFrame = requestAnimationFrame(resumePainting)
}

// 엔진은 도면 영역이 화면에 다시 붙기만 해도 크기가 바뀐 것으로 보고 전체를 한 번 더 그리고, 화면에서 떼어 두면 크기가 없다고 보고 그림을 지우기 때문
export function skipNeedlessResize(): void {
  const { curView } = AcApDocManager.instance
  const resize = curView['onWindowResize'].bind(curView)
  curView['onWindowResize'] = () => {
    const { clientWidth, clientHeight } = curView.container
    const isDetached = clientWidth === 0
    const isSame = clientWidth === curView.width && clientHeight === curView.height
    if (!isDetached && !isSame) resize()
  }
}

// 다른 앱에 다녀오거나 메모리가 모자랄 때 휴대폰의 브라우저가 그래픽 연결을 끊었다가 다시 잇기 때문. 엔진에 알리지 않으면 도면이 사라진 채로 남고, 움직여도 바탕색이 풀려 있는 문제
export function redrawOnContextRestored(): void {
  const { curView } = AcApDocManager.instance
  let lostColor = curView.backgroundColor
  curView.canvas.addEventListener('webglcontextlost', () => {
    lostColor = curView.backgroundColor
  })
  curView.canvas.addEventListener('webglcontextrestored', () => {
    curView.renderer.setClearColor(lostColor)
    curView.isDirty = true
  })
}

// 엔진의 범위에 문자를 더함. 엔진은 문자를 빼고 세어, 문자만 있는 배치가 빈 화면으로 나오고 가장자리의 문자가 전체 보기에서 잘리는 문제
export function getDrawingExtents(): AcGeBox2d | undefined {
  const extents = AcApDocManager.instance.curView.getDrawingExtents() ?? new AcGeBox2d()
  for (const { min, max } of listTextBoxes()) extents.expandByPoint(min).expandByPoint(max)
  return extents.isEmpty() ? undefined : extents
}

export function isWideDrawing(): boolean {
  const extents = getDrawingExtents()
  if (!extents) return false
  const { min, max } = extents
  return max.x - min.x > (max.y - min.y) * WIDE_DRAWING_RATIO
}

export function fitDrawing(): void {
  const extents = getDrawingExtents()
  if (extents) AcApDocManager.instance.curView.zoomTo(extents)
  markFitted()
}

// 도면 영역의 크기가 바뀌어도 엔진은 배율과 가운데를 그대로 둠. 확대해 보던 중이면 그대로가 맞지만, 전체 보기였다면 도면이 잘리거나 작게 남는 문제
export function refitOnResize(): void {
  AcApDocManager.instance.curView.events.viewResize.addEventListener(() => {
    if (isFitted()) fitDrawing()
  })
}

// 엔진은 측정선을 덧그릴 판의 크기를 화면에 보이는 사각형에서 재기 때문. 도면을 90도 돌려 보는 동안에는 폭과 높이가 뒤바뀌어 선이 중간에서 잘리는 문제
export function keepSizeWhenTurned(): void {
  const { canvas, container } = AcApDocManager.instance.curView
  for (const element of [canvas, container]) {
    const getVisibleRect = element.getBoundingClientRect.bind(element)
    element.getBoundingClientRect = () => {
      const rect = getVisibleRect()
      const { offsetWidth, offsetHeight } = element
      const isTurned = Math.round(rect.width) !== offsetWidth
      return isTurned ? new DOMRect(rect.x, rect.y, offsetWidth, offsetHeight) : rect
    }
  }
}

// 엔진은 다시 그리거나 도면을 열 때 화면을 움직이는 장치를 새로 붙이면서 앞의 것을 떼지 않음. 남은 장치마다 화면이 움직였다고 알려, 배경이나 배치를 바꿀수록 마크업을 여러 번 겹쳐 그려 느려지는 문제
export function releaseControlsOnReset(): void {
  const { curView } = AcApDocManager.instance
  const resetScene = curView['resetScene'].bind(curView)
  curView['resetScene'] = () => {
    curView['_layoutViewManager'].forEach((layoutView: typeof curView.activeLayoutView) => {
      for (const view of [layoutView, ...layoutView.viewportViews]) view['_cameraControls'].dispose()
    })
    resetScene()
  }
}

// 엔진은 다시 그리거나 도면을 열 때 측정과 마크업을 얹는 관리자를 새로 만들면서 지금 배치를 알려 주지 않음. 그대로 두면 되돌려 놓은 것이 모든 배치에 보이는 문제
export function syncOverlayLayout(): void {
  const { curView } = AcApDocManager.instance
  curView.htmlTransientManager.setActiveLayoutId(curView.activeLayoutBtrId)
}

// 명령 regen을 쓰지 않는 것은 끝나는 때를 알려 주지 않기 때문
export async function redrawDrawing(): Promise<void> {
  const { curView, curDocument } = AcApDocManager.instance
  keepMeasurement()
  keepMarkups()
  releaseGeometries()
  curView.clearForRegen()
  await curDocument.database.regen()
  await waitUntilDrawn()
  syncOverlayLayout()
  restoreMeasurement()
  restoreMarkups()
}
