import { AcApDocManager } from '@mlightcad/cad-simple-viewer'

// 두 점을 다 찍거나 취소할 때까지 대기
export async function measureDistance(): Promise<void> {
  await AcApDocManager.instance.executeCommandString('measuredistance')
}
