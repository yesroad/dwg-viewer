import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { AcDbPolyline } from '@mlightcad/data-model'
import type { Box } from '@/types/engine'
import type { MarkOptions, Sheet, SheetLayout } from '@/types/export'
import { mapInOrder } from '@/utils/inOrder'
import { touchesRegion } from '@/utils/region'
import { findSheetFrames, type PolylineShape } from '@/utils/sheetFrame'
import { getActiveSpace } from './background'
import { captureBox, toScreenRegion } from './capture'
import { getMarkRegions } from './markBounds'
import { renderPdf } from './pdfExport'

function toShape(polyline: AcDbPolyline): PolylineShape {
  const indexes = Array.from({ length: polyline.numberOfVertices }, (_, i) => i)
  return {
    points: indexes.map((i) => polyline.getPoint2dAt(i)),
    bulges: indexes.map((i) => polyline.getBulgeAt(i)),
    isClosed: polyline.closed,
  }
}

// 모형 공간의 도곽. 꺼진 레이어의 사각형은 화면에 없어 뺌. 배치는 배치마다 용지가 한 장이라 나누지 않음
export function listSheets(): Sheet[] {
  if (getActiveSpace() !== 'model') return []
  const { layerTable, blockTable } = AcApDocManager.instance.curDocument.database.tables
  const shapes: PolylineShape[] = []
  for (const entity of blockTable.modelSpace.newIterator()) {
    const layer = layerTable.getAt(entity.layer)
    if (entity instanceof AcDbPolyline && (!layer || (!layer.isOff && !layer.isFrozen))) shapes.push(toShape(entity))
  }
  return findSheetFrames(shapes).map((box, i) => ({ number: i + 1, box }))
}

function fitToSheet(marks: MarkOptions | null): MarkOptions | null {
  return marks && { ...marks, fitsRegion: true }
}

export function captureSheetImages(sheets: Sheet[], longSide: number, marks: MarkOptions | null): Promise<Blob[]> {
  return mapInOrder(sheets, ({ box }) => captureBox(box, longSide, fitToSheet(marks)))
}

function getUnion(boxes: Box[]): Box {
  return {
    min: { x: Math.min(...boxes.map(({ min }) => min.x)), y: Math.min(...boxes.map(({ min }) => min.y)) },
    max: { x: Math.max(...boxes.map(({ max }) => max.x)), y: Math.max(...boxes.map(({ max }) => max.y)) },
  }
}

// 고른 장을 모두 감싸는 범위를 한 번만 그림. 장마다 그리면 엔진이 범위 밖까지 모두 그려 넣어 큰 도면에서 장마다 몇 초, 수십 MB가 되는 문제
export async function renderSheetsPdf(
  sheets: Sheet[],
  title: string,
  marks: MarkOptions | null,
): Promise<{ bytes: Uint8Array; layout: SheetLayout }> {
  const { drawingUnitsToPdfPoints } = await import('@mlightcad/pdf-renderer')
  const frames = sheets.map(({ box }) => box)
  const box = getUnion(frames)
  const marked = marks ? getMarkRegions(marks.unit, 1) : []
  // 마크업 그림은 마크업이 있는 장에만. 장마다 긴 변 4,000px 그림을 만듦
  const markRegions = frames.map(toScreenRegion).filter((region) => marked.some((mark) => touchesRegion(region, mark)))
  const bytes = await renderPdf(box, title, markRegions, fitToSheet(marks))
  const { insunits } = AcApDocManager.instance.curDocument.database
  return { bytes, layout: { box, frames, pointsPerUnit: drawingUnitsToPdfPoints(insunits) } }
}
