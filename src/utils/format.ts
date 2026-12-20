import { UNIT_DECIMALS } from '@/constants/unit'
import type { LengthUnit } from '@/types/measure'

const KB = 1024
const MB = KB * 1024
const GB = MB * 1024

export function formatFileSize(bytes: number): string {
  if (bytes >= GB) return `${(bytes / GB).toFixed(1)} GB`
  if (bytes >= MB) return `${(bytes / MB).toFixed(1)} MB`
  return `${Math.ceil(bytes / KB)} KB`
}

// 저장한 시각은 UTC라 글자만 잘라 쓰면 우리나라에서 오전 9시 전에는 어제 날짜가 되는 것 방지
export function formatDate(time: string): string {
  const date = new Date(time)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}

// 0을 더하는 것은 아주 작은 음수를 반올림하면 "-0.0"으로 나오기 때문
export function formatCoordinate(value: number): string {
  const rounded = Math.round(value * 10) / 10 + 0
  return rounded.toLocaleString('ko-KR', { minimumFractionDigits: 1 })
}

// 아주 작은 음수가 "-0"으로 나오지 않는 부호 방식
export function formatLength(value: number, unit: LengthUnit): string {
  return value.toLocaleString('ko-KR', { maximumFractionDigits: UNIT_DECIMALS[unit], signDisplay: 'negative' })
}

// ㎡와 평. 1보다 작으면 소수 두 자리로는 0이 되기 쉬워 뜻있는 숫자 세 개를 남김
export function formatArea(value: number): string {
  return value.toLocaleString('ko-KR', value < 1 ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: 2 })
}
