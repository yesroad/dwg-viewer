import type { Device } from '@/types/device'

// 아이패드는 맥의 이름을, 태블릿의 안드로이드 크롬은 리눅스 PC의 이름을 대기 때문에 손가락으로 쓰는 기기인지부터 확인.
// 안드로이드의 파이어폭스는 Linux 없이 Android만 적음
// standalone은 아이폰, 아이패드, 맥의 사파리에만 있는 값
export function getDevice(): Device {
  if (navigator.maxTouchPoints === 0) return 'pc'
  if ('standalone' in navigator) return 'ios'
  return /Android|Linux/.test(navigator.userAgent) ? 'android' : 'pc'
}
