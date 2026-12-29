import { expect, test } from 'vitest'
import { BitWriter } from '@/test/dwg'
import {
  readAlignedDimension,
  readAngularDimension,
  readDiameterDimension,
  readInsert,
  readLinearDimension,
  readMText,
  readRadiusDimension,
  readText,
} from './annotationFields'
import { BitReader } from './bitReader'

const read = (bits: BitWriter) => new BitReader(bits.toBytes())
const toText = (bytes: Uint8Array) => new TextDecoder().decode(bytes)

test('한 줄 문자의 기울기, 맞춤과 맞춤점', () => {
  const bits = new BitWriter().byte(0).double(3).double(10).double(20)
  bits.add(3, 2).double(30).add(0, 2)
  bits.add(3, 2).double(0.1).double(0.2).double(250).double(0.8).text('A').bitShort(2).bitShort(4).bitShort(3)

  expect(readText(read(bits), toText)).toMatchObject({
    startPoint: { x: 10, y: 20 },
    endPoint: { x: 30, y: 20 },
    obliqueAngle: 0.1,
    rotation: 0.2,
    textHeight: 250,
    xScale: 0.8,
    generationFlag: 2,
    halign: 4,
    valign: 3,
  })
})

test('여러 줄 문자의 폭, 붙이는 자리, 줄 간격', () => {
  const bits = new BitWriter().point3d(1, 2).point3d(0, 0, 1).point3d(1, 0).bitDouble(900).bitDouble(250)
  bits.bitShort(5).bitShort(1).bitDouble(260).bitDouble(870).text('A').bitShort(2).bitDouble(1.5).add(0, 1)

  expect(readMText(read(bits), toText)).toMatchObject({
    rectWidth: 900,
    textHeight: 250,
    attachmentPoint: 5,
    drawingDirection: 1,
    extentsHeight: 260,
    extentsWidth: 870,
    lineSpacingStyle: 2,
    lineSpacing: 1.5,
  })
})

test.each([
  ['모두 1', (bits: BitWriter) => bits.add(3, 2), [1, 1, 1]],
  ['가로만 1', (bits: BitWriter) => bits.add(1, 2).add(3, 2).double(-1).add(0, 2), [1, -1, 1]],
  ['셋이 같음', (bits: BitWriter) => bits.add(2, 2).double(50), [50, 50, 50]],
  ['저마다 다름', (bits: BitWriter) => bits.add(0, 2).double(2).add(3, 2).double(3).add(3, 2).double(4), [2, 3, 4]],
])('블록 참조의 배율: %s', (_, addScale, [xScale, yScale, zScale]) => {
  const bits = addScale(new BitWriter().point3d(0, 0)).bitDouble(0.5).point3d(0, 0, 1).add(0, 1)
  expect(readInsert(read(bits))).toMatchObject({ xScale, yScale, zScale, rotation: 0.5 })
})

// 치수가 함께 가지는 값
const writeDimension = () => {
  const bits = new BitWriter().point3d(0, 0, 1).double(5).double(6).bitDouble(0).byte(3).text('')
  bits.bitDouble(0).bitDouble(0).point3d(1, 1, 1).bitDouble(0).bitShort(5).bitShort(1).bitDouble(2)
  return bits.bitDouble(1200).double(0).double(0)
}
const common = { textPoint: { x: 5, y: 6 }, textLineSpacingStyle: 2, measurement: 1200 }
const writeLinear = () => writeDimension().point3d(1, 0).point3d(2, 0).point3d(3, 0).bitDouble(0.1)
const writeRound = () => writeDimension().point3d(1, 0).point3d(2, 0).bitDouble(7)

test('선형 치수와 정렬 치수가 재는 두 점과 치수선의 자리', () => {
  const points = {
    subDefinitionPoint1: { x: 1 },
    subDefinitionPoint2: { x: 2 },
    definitionPoint: { x: 3 },
    obliqueAngle: 0.1,
  }

  expect(readLinearDimension(read(writeLinear().bitDouble(0.7)), toText)).toMatchObject({
    ...common,
    ...points,
    subclassMarker: 'AcDbRotatedDimension',
    dimensionType: 32,
    rotationAngle: 0.7,
  })
  expect(readAlignedDimension(read(writeLinear()), toText)).toMatchObject({
    ...common,
    ...points,
    subclassMarker: 'AcDbAlignedDimension',
    dimensionType: 33,
  })
})

test('각도 치수의 호와 두 선', () => {
  const bits = writeDimension().double(8).double(9).point3d(1, 0).point3d(2, 0).point3d(3, 0).point3d(4, 0)

  expect(readAngularDimension(read(bits), toText)).toMatchObject({
    ...common,
    subclassMarker: 'AcDb2LineAngularDimension',
    dimensionType: 34,
    arcPoint: { x: 8, y: 9 },
    subDefinitionPoint1: { x: 1 },
    subDefinitionPoint2: { x: 3 },
    centerPoint: { x: 4 },
  })
})

test('반지름 치수는 중심을 뒤에, 지름 치수는 앞에 적음', () => {
  expect(readRadiusDimension(read(writeRound()), toText)).toMatchObject({
    ...common,
    subclassMarker: 'AcDbRadialDimension',
    dimensionType: 36,
    definitionPoint: { x: 1 },
    centerPoint: { x: 2 },
    leaderLength: 7,
  })
  expect(readDiameterDimension(read(writeRound()), toText)).toMatchObject({
    ...common,
    subclassMarker: 'AcDbDiametricDimension',
    dimensionType: 35,
    centerPoint: { x: 1 },
    definitionPoint: { x: 2 },
    leaderLength: 7,
  })
})
