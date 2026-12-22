import { afterEach, expect, test, vi } from 'vitest'
import { getDevice } from './device'

afterEach(() => vi.unstubAllGlobals())

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64)'

test.each([
  {
    name: '아이폰',
    navigator: {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      maxTouchPoints: 5,
      standalone: false,
    },
    device: 'ios',
  },
  {
    name: '맥의 이름을 대는 아이패드',
    navigator: { userAgent: MAC, maxTouchPoints: 5, standalone: false },
    device: 'ios',
  },
  { name: '맥의 사파리', navigator: { userAgent: MAC, maxTouchPoints: 0, standalone: false }, device: 'pc' },
  {
    name: '안드로이드 휴대폰',
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 10; K)', maxTouchPoints: 5 },
    device: 'android',
  },
  {
    name: 'PC용 화면을 요청한 안드로이드 태블릿',
    navigator: { userAgent: LINUX, maxTouchPoints: 5 },
    device: 'android',
  },
  {
    name: '안드로이드의 파이어폭스',
    navigator: { userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:133.0)', maxTouchPoints: 5 },
    device: 'android',
  },
  { name: '리눅스 PC', navigator: { userAgent: LINUX, maxTouchPoints: 0 }, device: 'pc' },
  { name: '윈도우 PC', navigator: { userAgent: WINDOWS, maxTouchPoints: 0 }, device: 'pc' },
  { name: '터치가 되는 윈도우 노트북', navigator: { userAgent: WINDOWS, maxTouchPoints: 10 }, device: 'pc' },
])('쓰는 기기 구분 - $name은 $device', ({ navigator, device }) => {
  vi.stubGlobal('navigator', navigator)
  expect(getDevice()).toBe(device)
})
