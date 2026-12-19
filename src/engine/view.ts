import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { AcTrLineMaterialManager } from '@mlightcad/three-renderer'
import { DRAW_TIMEOUT_MS } from '@/constants/limits'

// 엔진이 재질을 복사하면서 점선의 배율이 그 순간의 값으로 굳기 때문에, 화면 배율을 따라 바뀌는 값으로 다시 이음. 빼면 확대해도 점선과 중심선이 실선으로 남음
function relinkLinetypeZoom() {
  const { curView } = AcApDocManager.instance
  curView.internalScene.traverse((object: object) => {
    const material: unknown = 'material' in object && object.material
    if (!(material instanceof Object && 'uniforms' in material)) return
    const { uniforms } = material
    if (uniforms instanceof Object && 'u_cameraZoom' in uniforms)
      uniforms.u_cameraZoom = AcTrLineMaterialManager.CameraZoomUniform
  })
  curView.isDirty = true
}

export async function waitUntilDrawn(): Promise<void> {
  const isDrawn = await AcApDocManager.instance.curView.waitUntilIdle(DRAW_TIMEOUT_MS)
  if (!isDrawn) throw new Error(`${DRAW_TIMEOUT_MS / 60_000}분 안에 도면을 다 그리지 못함`)
  relinkLinetypeZoom()
  // 처리가 끝난 객체가 화면에 나오는 다음 프레임까지
  await new Promise(requestAnimationFrame)
}

export function fitDrawing(): void {
  AcApDocManager.instance.curView.zoomToFitDrawing()
}

// 명령 regen은 끝나는 때를 알려 주지 않기 때문에, 같은 일을 하는 함수를 직접 부르고 기다림
export async function redrawDrawing(): Promise<void> {
  const { curView, curDocument } = AcApDocManager.instance
  curView.clearForRegen()
  await curDocument.database.regen()
  await waitUntilDrawn()
}
