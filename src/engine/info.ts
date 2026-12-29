import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import {
  AcDbOle2Frame,
  AcDbOleFrame,
  AcDbProxyEntity,
  AcDbRasterImage,
  AcDbWipeout,
  acdbExtractOleImageBlob,
  type AcDbDatabase,
  type AcDbEntity,
} from '@mlightcad/data-model'
import { OBJECT_LABELS, OTHER_OBJECT_LABEL } from '@/constants/objectLabel'
import { DRAWING_UNIT_LABELS } from '@/constants/unit'
import type { DrawingInfo, UndrawnObject } from '@/types/engine'
import { getBaseName } from '@/utils/fileName'
import { listParsedEntities } from './lazyEntities'
import { unknownObjectCount } from './status'
import { readReplacedFonts } from './summary'

// 엔진이 아무것도 그리지 않거나 테두리만 그리는 객체
function isUndrawn(entity: AcDbEntity): boolean {
  if (entity instanceof AcDbProxyEntity) return !entity.proxyGraphic?.length
  if (entity instanceof AcDbOle2Frame) return !acdbExtractOleImageBlob(entity.getOleObject())
  if (entity instanceof AcDbOleFrame) return true
  // 이미지를 물려받은 종류지만 그림 없이 바탕색으로 가리는 것이 제 모습
  if (entity instanceof AcDbWipeout) return false
  if (entity instanceof AcDbRasterImage) return !entity.image
  // 3D 솔리드, 영역, 표면
  return 'hasRenderableGeometry' in entity && !entity.hasRenderableGeometry
}

function countUndrawnObjects({ tables }: AcDbDatabase): UndrawnObject[] {
  const counts = new Map<string, number>()
  const add = (label: string, count: number) => counts.set(label, (counts.get(label) ?? 0) + count)
  for (const block of tables.blockTable.newIterator()) {
    for (const entity of listParsedEntities(block)) {
      if (isUndrawn(entity)) add(OBJECT_LABELS[entity.dxfTypeName] ?? OTHER_OBJECT_LABEL, 1)
    }
  }
  const unknownCount = unknownObjectCount.getSnapshot()
  if (unknownCount > 0) add(OTHER_OBJECT_LABEL, unknownCount)
  return [...counts].map(([label, count]) => ({ label, count }))
}

export function readDrawingInfo(): DrawingInfo {
  const { database } = AcApDocManager.instance.curDocument
  const xrefs = database.tables.blockTable.getUnresolvedXrefs()
  return {
    unit: DRAWING_UNIT_LABELS[database.insunits],
    missingXrefs: [...new Set(xrefs.map(({ pathName, name }) => getBaseName(pathName || name)))],
    undrawnObjects: countUndrawnObjects(database),
    replacedFonts: readReplacedFonts(),
  }
}
