import { expect, test } from 'vitest'
import { searchByName } from './searchName'

const items = [{ name: '1층 평면도.dwg' }, { name: 'PLAN_A.dxf' }, { name: '평면 상세'.normalize('NFD') }]

test('이름의 일부로 찾고 대소문자와 앞뒤 공백은 무시', () => {
  expect(searchByName(items, ' plan ')).toEqual([items[1]])
})

test('자모가 풀린 이름도 찾음', () => {
  expect(searchByName(items, '평면')).toEqual([items[0], items[2]])
})
