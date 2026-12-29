import { expect, test } from 'vitest'
import { BitWriter } from '@/test/dwg'
import { BitReader } from './bitReader'
import { readArc, readEllipse, readPolyline, readSpline } from './curveFields'

const read = (bits: BitWriter) => new BitReader(bits.toBytes())
// 두께 없음, 바로 선 방향
const addFlat = (bits: BitWriter) => bits.add(3, 2)

test('호와 타원', () => {
  const arc = addFlat(new BitWriter().point3d(1, 2, 3).bitDouble(4))
    .bitDouble(0.5)
    .bitDouble(1.5)
  expect(readArc(read(arc))).toEqual({
    type: 'ARC',
    center: { x: 1, y: 2, z: 3 },
    radius: 4,
    extrusionDirection: { x: 0, y: 0, z: 1 },
    startAngle: 0.5,
    endAngle: 1.5,
  })

  const ellipse = new BitWriter().point3d(1, 2).point3d(9, 0).point3d(0, 0, 1).bitDouble(0.25).bitDouble(0).bitDouble(6)
  expect(readEllipse(read(ellipse))).toMatchObject({ majorAxisEndPoint: { x: 9, y: 0 }, axisRatio: 0.25, endAngle: 6 })
})

test('폴리라인은 앞 꼭짓점에서 달라진 만큼만 적은 자리, 볼록한 정도, 폭을 꼭짓점마다 읽음', () => {
  const bits = new BitWriter()
    .bitShort(16 + 32 + 512)
    .bitLong(3)
    .bitLong(3)
    .bitLong(3)
  bits.double(10).double(20)
  bits.add(3, 2).double(30).add(0, 2)
  bits.add(0, 2).add(3, 2).double(50)
  bits.bitDouble(0).bitDouble(0.5).bitDouble(0)
  for (const width of [1, 2, 3, 4, 5, 6]) bits.bitDouble(width)

  expect(readPolyline(read(bits))).toMatchObject({
    flag: 560,
    vertices: [
      { id: 0, x: 10, y: 20, bulge: 0, startWidth: 1, endWidth: 2 },
      { id: 1, x: 30, y: 20, bulge: 0.5, startWidth: 3, endWidth: 4 },
      { id: 2, x: 30, y: 50, bulge: 0, startWidth: 5, endWidth: 6 },
    ],
  })
})

test('폴리라인의 두께, 높이, 고정 폭', () => {
  const bits = new BitWriter()
    .bitShort(1 + 2 + 4 + 8)
    .bitDouble(7)
    .bitDouble(8)
    .bitDouble(9)
    .point3d(0, 0, -1)
    .bitLong(1)
  expect(readPolyline(read(bits.double(1).double(2)))).toMatchObject({
    constantWidth: 7,
    elevation: 8,
    thickness: 9,
    extrusionDirection: { x: 0, y: 0, z: -1 },
    vertices: [{ x: 1, y: 2 }],
  })
})

test('깨진 파일에서 꼭짓점이 파일보다 많게 읽히면 버림', () => {
  expect(readPolyline(read(new BitWriter().bitShort(0).bitLong(0xffffffff)))).toBeUndefined()
})

// 조정점 둘로 적은 스플라인
const writeControlPoints = (kind: number) => {
  const bits = new BitWriter().bitLong(kind).bitLong(2).add(0, 3).bitDouble(0.1).bitDouble(0.2)
  bits.bitLong(3).bitLong(2).add(1, 1)
  bits.bitDouble(0).bitDouble(1).bitDouble(4)
  return bits.point3d(1, 2).bitDouble(0.5).point3d(3, 4).bitDouble(0.25)
}

test('조정점으로 적은 스플라인의 매듭, 조정점, 가중치', () => {
  expect(readSpline(read(writeControlPoints(1)))).toMatchObject({
    degree: 2,
    numberOfKnots: 3,
    numberOfControlPoints: 2,
    knotTolerance: 0.1,
    controlTolerance: 0.2,
    knots: [0, 1, 4],
    controlPoints: [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ],
    weights: [0.5, 0.25],
    fitPoints: [],
  })
})

test('지나는 점으로 적은 스플라인의 접선과 점', () => {
  const bits = new BitWriter().bitLong(2).bitLong(3).bitDouble(0.3).point3d(1, 0).point3d(0, 1)
  bits.bitLong(2).point3d(5, 6).point3d(7, 8)

  expect(readSpline(read(bits))).toMatchObject({
    degree: 3,
    fitTolerance: 0.3,
    startTangent: { x: 1, y: 0 },
    endTangent: { x: 0, y: 1 },
    numberOfFitPoints: 2,
    fitPoints: [
      { x: 5, y: 6 },
      { x: 7, y: 8 },
    ],
    controlPoints: [],
  })
})

test('적는 방법을 모르는 스플라인과, 점이 파일보다 많게 읽히는 스플라인은 파서가 읽음', () => {
  expect(readSpline(read(writeControlPoints(3)))).toBeUndefined()
  const fit = new BitWriter().bitLong(2).bitLong(3).bitDouble(0).point3d(0, 0).point3d(0, 0)
  expect(readSpline(read(fit.bitLong(0xffffffff)))).toBeUndefined()
  const control = new BitWriter().bitLong(1).bitLong(3).add(0, 3).bitDouble(0).bitDouble(0)
  expect(readSpline(read(control.bitLong(0).bitLong(0xffffffff)))).toBeUndefined()
})
