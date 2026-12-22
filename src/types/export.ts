import type { Box } from './engine'
import type { LengthUnit } from './measure'

// 내보내는 그림에 마크업과 측정을 함께 그릴 때. 측정값은 이 단위로 적음
export type MarkOptions = {
  unit: LengthUnit
  // 도곽 한 장처럼 화면보다 작을 수 있는 범위. 켜면 그 범위를 화면에 맞춰 본 크기로 그림
  fitsRegion?: boolean
}

// 도곽 한 장. 번호는 읽는 순서(위 줄부터 왼쪽에서 오른쪽)로 1부터
export type Sheet = { number: number; box: Box }

// 여러 장을 한 번에 그린 PDF에서 장마다 한 쪽을 떼어 낼 때 필요한 값
export type SheetLayout = {
  // PDF에 그린 범위(도면 좌표)
  box: Box
  frames: Box[]
  // 도면 단위 1이 실제 크기로 몇 pt인지
  pointsPerUnit: number
}
