import { describe, expect, test } from 'vitest'
import { includesText, removeFormatCodes, splitByMatch } from './searchText'

describe('서식 코드 지우기', () => {
  test.each([
    ['%%u평면도%%u', '평면도'],
    ['%%C50 %%p0.5 45%%d', 'Ø50 ±0.5 45°'],
    ['%%176 100%%%', '° 100%'],
    ['  사 무  실 ', '사 무 실'],
    ['할인 50%', '할인 50%'],
  ])('%s', (raw, expected) => {
    expect(removeFormatCodes(raw)).toBe(expected)
  })
})

describe('문자 맞춰 보기', () => {
  test.each([
    ['글자 사이의 공백', '사 무 실 -1', '사무실'],
    ['검색어의 공백', '주출입구', '주 출입구'],
    ['대소문자', 'Section A-A', 'SECTION'],
    ['㎡와 m2', '거실 12.5㎡', '12.5m2'],
    ['전각과 반각', 'Ａ－101', 'a-101'],
    ['자모가 풀린 글자', '평면도'.normalize('NFD'), '평면'],
  ])('%s는 구분하지 않음', (_, text, query) => {
    expect(includesText(text, query)).toBe(true)
  })

  test.each([
    ['다른 글자', '사무실', '사무소'],
    ['낱자로 적은 글자', 'ㅅㅏ무실', '사무실'],
  ])('%s는 찾지 않음', (_, text, query) => {
    expect(includesText(text, query)).toBe(false)
  })
})

describe('맞는 글자 나누기', () => {
  test.each([
    ['사이의 공백까지 묶음', '사 무 실 -1', '사무실', { before: '', match: '사 무 실', after: ' -1' }],
    ['풀어서 맞춘 글자는 원문의 한 글자로', '12.5㎡ 거실', 'm2', { before: '12.5', match: '㎡', after: ' 거실' }],
    ['확장 한자 뒤의 글자도 제자리', '𠮷田 사무실', '사무', { before: '𠮷田 ', match: '사무', after: '실' }],
    ['여러 번 나오면 처음 것', '1층 거실, 2층 거실', '거실', { before: '1층 ', match: '거실', after: ', 2층 거실' }],
    [
      '앞이 길면 줄임',
      '주소: 대전광역시 서구 둔산동 선사로',
      '둔산동',
      { before: '…전광역시 서구 ', match: '둔산동', after: ' 선사로' },
    ],
  ])('%s', (_, text, query, expected) => {
    expect(splitByMatch(text, query)).toEqual(expected)
  })
})
