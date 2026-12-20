import { expect, test } from 'vitest'
import { getReplacedFonts } from './replacedFonts'

test('앱에 실은 도면 폰트가 아닌 것만 남김', () => {
  expect(getReplacedFonts(['Noto Sans KR', 'NotoSansKR-Regular', 'romans', 'ghs.shx'])).toEqual(['romans', 'ghs.shx'])
})

test('대소문자나 확장자만 다른 같은 폰트는 한 번만', () => {
  expect(getReplacedFonts(['romans', 'hsw.shx', 'HSW', 'Gulim', 'gulim.ttc'])).toEqual(['romans', 'hsw.shx', 'Gulim'])
})

test('폰트가 적혀 있지 않은 스타일은 뺌', () => {
  expect(getReplacedFonts(['', 'STANDARD', 'Standard'])).toEqual([])
})
