import { afterEach, expect, test, vi } from 'vitest'
import { formatCoordinate, formatDate, formatFileSize } from './format'

afterEach(() => vi.unstubAllEnvs())

test.each([
  [0, '0 KB'],
  [300, '1 KB'],
  [884_736, '864 KB'],
  [1_258_291, '1.2 MB'],
  [1_288_490_189, '1.2 GB'],
])('%d바이트는 %s', (bytes, text) => {
  expect(formatFileSize(bytes)).toBe(text)
})

test('날짜는 기기의 시간대로 적음', () => {
  vi.stubEnv('TZ', 'Asia/Seoul')
  expect(formatDate('2026-12-16T23:30:00.000Z')).toBe('2026-12-17')
  expect(formatDate('2026-01-05T03:00:00.000Z')).toBe('2026-01-05')
})

test.each([
  [4812, '4,812.0'],
  [-2300.46, '-2,300.5'],
  [-0.01, '0.0'],
  [1_234_567.891, '1,234,567.9'],
])('좌표 %d은 %s', (value, text) => {
  expect(formatCoordinate(value)).toBe(text)
})
