import type { ToText } from './annotationFields'
import type { BitReader } from './bitReader'
import { ENTITY_FIELDS, type Names } from './entityFields'
import type { ParsedEntity } from './model'
import { isDimensionType, readEntityHeader, readReferences, readType } from './objectHeader'

// 객체마다 고른 선 두께의 번호를 100분의 1mm로 바꾸는 표
const LINE_WEIGHTS = [
  0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211,
]
const LINE_WEIGHT_BY_LAYER = -1
const SPECIAL_LINE_WEIGHTS = new Map([
  [30, -2], // 블록을 따름
  [31, -3], // 기본값
])
// 레이어를 찾지 못한 객체가 놓이는 레이어. 파서와 같음
export const DEFAULT_LAYER = '0'

export function toHandleText(handle: number): string {
  return handle.toString(16).toUpperCase()
}

// 종류마다 다른 값과 함께 가지는 값. 파서가 맡을 객체는 undefined
function readEntity(reader: BitReader, offset: number, toText: ToText) {
  const fields = ENTITY_FIELDS.get(readType(reader, offset))
  if (!fields) return undefined
  const header = readEntityHeader(reader, offset)
  const values = fields.read(reader, toText)
  // 값을 하나라도 잘못 읽으면 끝나는 자리가 어긋남
  if (!values || reader.position !== header.handleStart) return undefined
  const references = readReferences(reader, header)
  // 파서가 치수 스타일의 주석 축척을 치수의 확장 사전에서 찾음
  if (isDimensionType(header.type) && references.dictionary !== 0) return undefined
  return { header, values, references, readNames: fields.readNames }
}

// 핸들이 handle인 객체를 decodeEntity로 읽을 수 있는지
export function canDecodeEntity(reader: BitReader, offset: number, handle: number): boolean {
  return readEntity(reader, offset, () => '')?.header.handle === handle
}

// 객체에 적힌 문자. 문자를 적지 않는 종류는 undefined
export function readEntityText(reader: BitReader, offset: number, toText: ToText): string | undefined {
  const values = readEntity(reader, offset, toText)?.values
  return values && 'text' in values ? String(values.text) : undefined
}

// 자주 나오는 종류의 객체 하나를 파서가 만드는 것과 같은 모양으로 읽음. 파서가 맡을 객체는 undefined
export function decodeEntity(
  reader: BitReader,
  offset: number,
  toText: ToText,
  names: Names,
  owner: string,
): ParsedEntity | undefined {
  const entity = readEntity(reader, offset, toText)
  if (!entity) return undefined
  const { header, values, references, readNames } = entity
  const { dictionary, layer, lineType } = references
  // 펼쳐서(...) 새로 만들면 두 배 느림
  return Object.assign(
    values,
    readNames?.(() => reader.handle(header.handle), names),
    {
      handle: toHandleText(header.handle),
      ownerDictionaryHardId: toHandleText(dictionary),
      ownerBlockRecordSoftId: owner,
      layer: names.layers.get(layer) ?? DEFAULT_LAYER,
      lineType: names.lineTypes.get(lineType) ?? '',
      lineTypeScale: header.lineTypeScale,
      lineweight:
        LINE_WEIGHTS[header.lineWeight] ?? SPECIAL_LINE_WEIGHTS.get(header.lineWeight) ?? LINE_WEIGHT_BY_LAYER,
      colorIndex: header.colorIndex,
      colorName: '',
      isVisible: !header.isInvisible,
      transparency: 0,
      transparencyType: 0,
      // xdata는 넣지 않음. 이 형식은 파서가 앱 이름을 깨진 글자로 읽어, 넣어도 엔진이 찾지 못함
    },
  )
}
