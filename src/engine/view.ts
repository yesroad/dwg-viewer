import { AcApDocManager, AcEdCorsorType, acgiIsLightBackground } from '@mlightcad/cad-simple-viewer'
import { AcTrLineMaterialManager } from '@mlightcad/three-renderer'
import { DRAW_TIMEOUT_MS } from '@/constants/limits'
import { background, markFitted } from './status'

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

// 엔진이 재질을 복사하면서 점선의 배율이 그 순간의 값으로 굳기 때문. 화면 배율을 따라 바뀌는 값으로 다시 잇지 않으면 확대해도 점선과 중심선이 실선으로 보이는 문제. 흑백도 재질을 복사하므로 흑백을 입힌 뒤에 부름
function relinkLinetypeZoom() {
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
  relinkLinetypeZoom()
  publishBackground()
  // 도면을 열거나 배치를 바꿀 때마다 커서가 화살표로 돌아가는 문제. 점을 받는 중이면 엔진의 십자선을 그대로 둠
  if (!curView.editor.isActive) curView.setCursor(AcEdCorsorType.Grab)
  // 처리가 끝난 객체가 화면에 나오는 다음 프레임까지 대기
  await new Promise(requestAnimationFrame)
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

export function fitDrawing(): Promise<void> {
  return new Promise((resolve) => {
    AcApDocManager.instance.curView.zoomToFitDrawing(0, undefined, () => {
      markFitted()
      resolve()
    })
  })
}

// 명령 regen을 쓰지 않는 것은 끝나는 때를 알려 주지 않기 때문
export async function redrawDrawing(): Promise<void> {
  const { curView, curDocument } = AcApDocManager.instance
  releaseGeometries()
  curView.clearForRegen()
  await curDocument.database.regen()
  await waitUntilDrawn()
}
