import { AcCmTransparency, type AcDbDatabase, AcDbEntity } from '@mlightcad/data-model'
import { AcDbLibreDwgConverter } from '@mlightcad/libredwg-converter'
import { dropUndrawnDimensionPoints } from './memory'

// DWG 파서가 파일에서 읽어 낸 자료. 파서의 타입은 가져올 수 없어 변환기의 인자에서 얻음
type Model = Parameters<AcDbLibreDwgConverter['processBlockTables']>[0]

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

  // 엔진은 블록을 도면 자료로 바꾼 뒤에도 파서가 읽어 낸 원본을 변환이 모두 끝날 때까지 들고 있음. 블록이 수만 개인 도면은 이 원본만 수백 MB라, 이어서 모형 공간을 바꾸는 동안 메모리가 가장 많이 쌓임. 모형 공간의 객체는 이 뒤에 바꾸므로 남김
  protected override processBlockTables(model: Model, db: AcDbDatabase) {
    dropUndrawnDimensionPoints(model.tables.BLOCK_RECORD.entries, db)
    super.processBlockTables(model, db)
    for (const record of model.tables.BLOCK_RECORD.entries) {
      if (!db.tables.blockTable.getAt(record.name)?.isModelSapce) record.entities = []
    }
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
