import { afterEach, expect, test, vi } from 'vitest'
import type { LengthUnit } from '@/types/measure'
import { formatArea, formatCoordinate, formatDate, formatFileSize, formatLength } from './format'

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

test.each<[number, LengthUnit, string]>([
  [4500, 'mm', '4,500'],
  [4499.99999, 'mm', '4,500'],
  [-1234.56, 'mm', '-1,234.6'],
  [-0.00001, 'mm', '0'],
  [12.345, 'cm', '12.35'],
  [4.5006, 'm', '4.5006'],
  [177.1654, 'inch', '177.17'],
])('길이 %d %s는 %s', (value, unit, text) => {
  expect(formatLength(value, unit)).toBe(text)
})

test.each([
  [24, '24'],
  [1234.567, '1,234.57'],
  [0.001, '0.001'],
  [0.0123456, '0.0123'],
  [0, '0'],
])('넓이 %d은 %s', (value, text) => {
  expect(formatArea(value)).toBe(text)
})
