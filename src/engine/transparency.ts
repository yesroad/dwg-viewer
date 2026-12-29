import { AcCmTransparency, AcDbEntity } from '@mlightcad/data-model'

// 블록의 투명도를 따르는 객체는 값이 0인데 엔진이 완전히 투명한 것으로 그려, 치수 화살촉처럼 칠한 면이 화면에서 사라지는 문제
export function setupTransparency(): void {
  const { worldDraw } = AcDbEntity.prototype
  AcDbEntity.prototype.worldDraw = function (this: AcDbEntity, renderer, delay) {
    if (this.transparency.alpha === 0) this.transparency = new AcCmTransparency()
    return worldDraw.call(this, renderer, delay)
  }
}
