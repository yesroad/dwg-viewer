import { AcCmTransparency, AcDbEntity } from '@mlightcad/data-model'
import { AcDbLibreDwgConverter } from '@mlightcad/libredwg-converter'

// DWG 파서가 적는 투명도 방식의 번호
const BY_BLOCK = 1
const BY_VALUE = 3

// 엔진의 변환기가 두 번호를 거꾸로 알아, 투명도를 직접 정한 객체의 값을 버리고 불투명하게 그리는 문제
export class DwgConverter extends AcDbLibreDwgConverter {
  protected override async parse(data: ArrayBuffer, timeout?: number) {
    const result = await super.parse(data, timeout)
    for (const { entities } of result.model?.tables.BLOCK_RECORD.entries ?? []) {
      for (const entity of entities) {
        if (entity.transparencyType === BY_VALUE) entity.transparencyType = BY_BLOCK
      }
    }
    return result
  }
}

// 블록의 투명도를 따르는 객체는 값이 0인데 엔진이 완전히 투명한 것으로 그려, 치수 화살촉처럼 칠한 면이 화면에서 사라지는 문제
export function setupTransparency(): void {
  const { worldDraw } = AcDbEntity.prototype
  AcDbEntity.prototype.worldDraw = function (this: AcDbEntity, renderer, delay) {
    if (this.transparency.alpha === 0) this.transparency = new AcCmTransparency()
    return worldDraw.call(this, renderer, delay)
  }
}
