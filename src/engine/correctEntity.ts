import type { AcDbSpline } from '@mlightcad/data-model'
import type { ParsedEntity } from './dwg/model'

type ParsedSpline = ParsedEntity & Parameters<typeof AcDbSpline.fromDwgSpline>[0]

// DWG 파서가 적는 투명도 방식의 번호
const BY_BLOCK = 1
const BY_VALUE = 3

// 스플라인의 flag. 닫힌 곡선인지와, 지나는 점의 간격을 점 사이의 거리로 정하는지
const DWG_SPLINE_FLAG = { closed: 4, chord: 8 } as const
const DXF_SPLINE_FLAG = { closed: 1, chord: 1024 } as const

const isSpline = (entity: ParsedEntity): entity is ParsedSpline => entity.type === 'SPLINE'

// 파서가 적은 값 가운데 엔진이 다른 뜻으로 읽는 것을 바꿈. 두 번 부르면 바꾼 값을 또 바꾸므로 객체마다 한 번만 부름
export function correctEntity(entity: ParsedEntity): void {
  // 엔진의 변환기가 두 번호를 거꾸로 알아, 투명도를 직접 정한 객체의 값을 버리고 불투명하게 그리는 문제
  if (entity.transparencyType === BY_VALUE) entity.transparencyType = BY_BLOCK
  // 파서는 DWG의 값을 그대로 적고 엔진은 DXF의 값으로 읽음. 지나는 점으로 그렸다는 표시(1)가 닫힌 곡선으로 읽혀, 곡선의 끝과 처음이 이어지거나 점이 셋 이하인 곡선이 빠지는 문제
  if (isSpline(entity) && entity.fitPoints.length > 0) {
    const { flag } = entity
    entity.flag = 0
    if (flag & DWG_SPLINE_FLAG.closed) entity.flag |= DXF_SPLINE_FLAG.closed
    if (flag & DWG_SPLINE_FLAG.chord) entity.flag |= DXF_SPLINE_FLAG.chord
  }
}
