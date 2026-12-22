import type { AcApMarkupRecord, AcApMeasurementRecord } from '@mlightcad/cad-simple-viewer'
import type { Annotation } from '@/types/annotation'
import { placeMarkups, readMarkups, showMarkups } from './markup'
import { placeMeasurements, readMeasurements } from './measure'
import { syncOverlayLayout } from './view'

// 저장소는 기록의 모양을 모른 채 그대로 돌려주므로 엔진에 넘기기 전에 확인
function hasShape(value: unknown, keys: readonly string[]): boolean {
  return typeof value === 'object' && value !== null && keys.every((key) => key in value)
}

function isMarkupRecord(value: unknown): value is AcApMarkupRecord {
  return hasShape(value, ['id', 'type', 'style', 'geometry'])
}

function isMeasurementRecord(value: unknown): value is AcApMeasurementRecord {
  return hasShape(value, ['id', 'type', 'style', 'geometry'])
}

export function readAnnotation(): Annotation {
  return { markups: readMarkups(), measurements: readMeasurements() }
}

export function restoreAnnotation({ markups, measurements }: Annotation): void {
  syncOverlayLayout()
  showMarkups(true)
  placeMarkups(markups.filter(isMarkupRecord))
  placeMeasurements(measurements.filter(isMeasurementRecord))
}
