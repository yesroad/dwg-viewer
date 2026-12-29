import {
  readAlignedDimension,
  readAngularDimension,
  readDiameterDimension,
  readInsert,
  readLinearDimension,
  readMText,
  readRadiusDimension,
  readText,
  type ToText,
} from './annotationFields'
import type { BitReader } from './bitReader'
import { readArc, readCircle, readEllipse, readLine, readPoint, readPolyline, readSpline } from './curveFields'
import { OBJECT_TYPE } from './objectHeader'
import { readOleFrame } from './oleFields'

// 핸들로 찾는 이름
export type Names = Record<
  'layers' | 'lineTypes' | 'textStyles' | 'dimensionStyles' | 'blocks',
  { get: (handle: number) => string | undefined }
>
type ReadNames = (readHandle: () => number, names: Names) => object
type EntityFields = {
  read: (reader: BitReader, toText: ToText) => { type: string } | undefined
  readNames?: ReadNames
}

const readTextNames: ReadNames = (readHandle, { textStyles }) => ({ styleName: textStyles.get(readHandle()) })
const readInsertNames: ReadNames = (readHandle, { blocks }) => ({ name: blocks.get(readHandle()) })
const readDimensionNames: ReadNames = (readHandle, { dimensionStyles, blocks }) => ({
  styleName: dimensionStyles.get(readHandle()),
  name: blocks.get(readHandle()),
})

// 직접 읽는 종류. 여기에 없는 것은 파서가 읽음
export const ENTITY_FIELDS: ReadonlyMap<number, EntityFields> = new Map<number, EntityFields>([
  [OBJECT_TYPE.LINE, { read: readLine }],
  [OBJECT_TYPE.POINT, { read: readPoint }],
  [OBJECT_TYPE.CIRCLE, { read: readCircle }],
  [OBJECT_TYPE.ARC, { read: readArc }],
  [OBJECT_TYPE.ELLIPSE, { read: readEllipse }],
  [OBJECT_TYPE.SPLINE, { read: readSpline }],
  [OBJECT_TYPE.LWPOLYLINE, { read: readPolyline }],
  [OBJECT_TYPE.OLE2FRAME, { read: readOleFrame }],
  [OBJECT_TYPE.TEXT, { read: readText, readNames: readTextNames }],
  [OBJECT_TYPE.MTEXT, { read: readMText, readNames: readTextNames }],
  [OBJECT_TYPE.INSERT, { read: readInsert, readNames: readInsertNames }],
  [OBJECT_TYPE.DIMENSION_LINEAR, { read: readLinearDimension, readNames: readDimensionNames }],
  [OBJECT_TYPE.DIMENSION_ALIGNED, { read: readAlignedDimension, readNames: readDimensionNames }],
  [OBJECT_TYPE.DIMENSION_ANGULAR, { read: readAngularDimension, readNames: readDimensionNames }],
  [OBJECT_TYPE.DIMENSION_RADIUS, { read: readRadiusDimension, readNames: readDimensionNames }],
  [OBJECT_TYPE.DIMENSION_DIAMETER, { read: readDiameterDimension, readNames: readDimensionNames }],
])
