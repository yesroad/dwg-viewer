import { AcDbLeader, AcGeSpline3d } from '@mlightcad/data-model'

// 엔진은 곡선 지시선을 늘 3차로 만들어, 점이 셋 이하이면 오류를 내고 지시선을 통째로 빠뜨리는 문제. 점의 수에 맞춰 차수를 낮춤
export function setupCurvedLeaders(): void {
  AcDbLeader.prototype['createSplineIfNeeded'] = function (this: AcDbLeader) {
    const { isSplined, numVertices } = this
    if (!isSplined || numVertices < 2 || (this['_splineGeo'] && !this['_updated'])) return
    this['_splineGeo'] = new AcGeSpline3d(this['_vertices'], 'Uniform', Math.min(3, numVertices - 1))
    this['_updated'] = false
  }
}
