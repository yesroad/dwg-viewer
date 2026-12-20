import { expect, test } from 'vitest'
import { describeFormat } from './dwgFormat'

test('형식 이름과 이 형식으로 저장하는 AutoCAD의 연도를 함께 적음', () => {
  expect(describeFormat('AC1027')).toEqual({
    name: '2013 형식',
    description: 'AutoCAD 2013 ~ 2017의 형식 (AC1027)',
  })
  expect(describeFormat('AC1032')).toEqual({ name: '2018 형식', description: 'AutoCAD 2018 이후의 형식 (AC1032)' })
})

test.each(['AC1009', 'AC1014'])('표보다 오래된 %s는 2000 이전 형식', (version) => {
  expect(describeFormat(version)).toEqual({
    name: '2000 이전 형식',
    description: `AutoCAD R14까지의 형식 (${version})`,
  })
})

test('표보다 새로운 버전은 알 수 없는 형식으로 알림', () => {
  expect(describeFormat('AC1035').name).toBe('알 수 없는 형식')
})

test('버전이 적혀 있지 않은 파일은 없다고 알림', () => {
  expect(describeFormat(null).name).toBe('버전 표시 없음')
})
