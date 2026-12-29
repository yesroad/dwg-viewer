import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import {
  AcDbBlockTableRecord,
  type AcDbConversionProgressCallback,
  type AcDbDatabase,
  type AcDbEntity,
  AcDbOle2Frame,
} from '@mlightcad/data-model'
import { AcDbLibreDwgConverter } from '@mlightcad/libredwg-converter'
import { runInSlices } from '@/utils/runInSlices'
import { drawLayouts } from './drawLayouts'
import type { Model, ParsedEntity } from './dwg/model'
import { type SplitDrawing, splitDrawing } from './dwg/splitDrawing'
import { hasLazyEntities, setLazyEntities } from './lazyEntities'
import { dropUndrawnDimensionPoints, isUndrawnDimensionPoint } from './memory'

// DWG 파서가 적는 투명도 방식의 번호
const BY_BLOCK = 1
const BY_VALUE = 3

// 엔진의 변환기는 바꾼 객체를 블록에 넣기만 하고 돌려주지 않음. 도면에 없는 블록을 넘겨 객체만 받음
class EntityReceiver extends AcDbBlockTableRecord {
  private entity: AcDbEntity | undefined

  override appendEntity(entities: AcDbEntity | AcDbEntity[]): void {
    this.entity = Array.isArray(entities) ? entities[0] : entities
  }

  // 깨진 객체를 바꾸다 오류가 나면 아무것도 받지 못하므로, 앞서 받은 객체를 남기지 않음
  take(): AcDbEntity | undefined {
    const { entity } = this
    this.entity = undefined
    return entity
  }
}

// 엔진의 변환기가 두 번호를 거꾸로 알아, 투명도를 직접 정한 객체의 값을 버리고 불투명하게 그리는 문제
function swapTransparencyType({ tables }: Model) {
  for (const { entities } of tables.BLOCK_RECORD.entries) {
    for (const entity of entities) {
      if (entity.transparencyType === BY_VALUE) entity.transparencyType = BY_BLOCK
    }
  }
}

export class DwgConverter extends AcDbLibreDwgConverter {
  // 파서에 일부만 넘긴 도면의 나머지
  private readonly drawings = new WeakMap<Model, SplitDrawing>()
  private readonly receiver = new EntityReceiver()

  protected override async parse(data: ArrayBuffer, timeout?: number) {
    const drawing = await runInSlices(splitDrawing(data))
    const result = await super.parse(drawing?.rest ?? data, timeout)
    if (result.model) {
      swapTransparencyType(result.model)
      if (drawing) this.drawings.set(result.model, drawing)
    }
    return result
  }

  // 도면 자료를 채우는 첫 단계. 엔진이 새로 매기는 핸들이 직접 읽을 객체의 핸들과 겹치지 않게 함
  protected override processLineTypes(model: Model, db: AcDbDatabase) {
    const drawing = this.drawings.get(model)
    if (drawing) db.updateMaxHandle(drawing.lastHandle)
    super.processLineTypes(model, db)
  }

  // 엔진은 블록을 도면 자료로 바꾼 뒤에도 파서가 읽어 낸 원본을 변환이 모두 끝날 때까지 들고 있음. 블록이 수만 개인 도면은 이 원본만 수백 MB라, 이어서 모형 공간을 바꾸는 동안 메모리가 가장 많이 쌓임. 모형 공간의 객체는 이 뒤에 바꾸므로 남김
  protected override processBlockTables(model: Model, db: AcDbDatabase) {
    const { entries } = model.tables.BLOCK_RECORD
    dropUndrawnDimensionPoints(entries, db)
    const isSplit = this.drawings.has(model)
    if (isSplit) this.addParsedEntities(model, db)
    else super.processBlockTables(model, db)
    for (const record of entries) {
      if (isSplit || !db.tables.blockTable.getAt(record.name)?.isModelSapce) record.entities = []
    }
  }

  // 파서가 읽은 객체도 직접 읽는 객체와 섞어 원래 순서로 그려야 하므로, 넣기만 하고 화면에는 알리지 않음
  private addParsedEntities(model: Model, db: AcDbDatabase) {
    const { context } = AcApDocManager.instance
    context.suspend()
    try {
      super.processBlockTables(model, db)
      for (const { name, entities } of model.tables.BLOCK_RECORD.entries) {
        const isModel = AcDbBlockTableRecord.isModelSapceName(name)
        if (isModel) void this['processEntitiesInBlock'](entities, db.tables.blockTable.modelSpace)
      }
    } finally {
      context.resume()
    }
  }

  // 그리기 바로 앞 단계. 엔진이 끝나기를 기다려 줌
  protected override async processBlocks(model: Model, db: AcDbDatabase) {
    const drawing = this.drawings.get(model)
    if (!drawing) return
    this.drawings.delete(model)
    const isUndrawnPoint = (blockName: string, layer: string) => isUndrawnDimensionPoint(blockName, layer, db)
    const packed = await runInSlices(drawing.pack(model.tables, isUndrawnPoint))
    setLazyEntities(db, { packed, convert: (parsed) => this.convert(parsed) })
  }

  private convert(parsed: ParsedEntity): AcDbEntity | undefined {
    // 엔진의 함수는 async지만 안에서 기다리는 곳이 없어, 부르고 나면 객체가 바로 들어 있음
    void this['processEntitiesInBlock']([parsed], this.receiver)
    const entity = this.receiver.take()
    // 엔진의 변환기는 OLE 개체의 자료를 16진수 글자로만 받음. 글자로 바꿨다가 되돌리면 자료의 수십 배를 쓰므로 바로 넣음
    if (entity instanceof AcDbOle2Frame && 'oleData' in parsed && parsed.oleData instanceof Uint8Array) {
      entity.loadOleObjectFromDxf(parsed.oleData.length, parsed.oleData)
    }
    return entity
  }

  protected override async processEntities(
    model: Model,
    db: AcDbDatabase,
    minimumChunkSize: number,
    startPercentage: { value: number },
    progress?: AcDbConversionProgressCallback,
  ) {
    if (!hasLazyEntities(db)) {
      await super.processEntities(model, db, minimumChunkSize, startPercentage, progress)
      return
    }
    // 파서가 준 것은 모두 도면 자료로 옮긴 뒤인데 엔진은 다 그릴 때까지 들고 있음
    model.tables.BLOCK_RECORD.entries = []
    await drawLayouts(db, startPercentage, progress)
  }
}
