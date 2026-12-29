import { AcDbSpline } from '@mlightcad/data-model'
import { expect, test } from 'vitest'
import { correctEntity } from './correctEntity'

const ORIGIN = { x: 0, y: 0, z: 0 }
const POINTS = [ORIGIN, { x: 10, y: 5, z: 0 }, { x: 20, y: 0, z: 0 }, { x: 30, y: 8, z: 0 }]

// 지나는 점으로 그린 스플라인을 고친 뒤 엔진이 만드는 곡선. flag는 DWG에 적힌 값
function drawSpline(flag: number, pointCount: number) {
  const spline = {
    type: 'SPLINE',
    handle: '1',
    layer: '0',
    ownerBlockRecordSoftId: '2',
    transparencyType: 0,
    flag,
    degree: 3,
    numberOfKnots: 0,
    numberOfControlPoints: 0,
    numberOfFitPoints: pointCount,
    knots: [],
    controlPoints: [],
    fitPoints: POINTS.slice(0, pointCount),
    startTangent: ORIGIN,
    endTangent: ORIGIN,
  }
  correctEntity(spline)
  return AcDbSpline.fromDwgSpline(spline)
}

test('지나는 점으로 그린 스플라인은 점이 둘이어도 만들어지고, 끝과 처음이 이어지지 않음', () => {
  for (const pointCount of [2, 3, 4]) {
    const curve = drawSpline(1 + 8, pointCount)
    expect(curve?.closed).toBe(false)
    expect(curve?.getPointAtParam(curve.endParam)).toMatchObject(POINTS[pointCount - 1])
  }
})

test('닫아서 그린 스플라인은 닫힌 채로 만들어짐', () => {
  expect(drawSpline(1 + 4 + 8, 4)?.closed).toBe(true)
})
