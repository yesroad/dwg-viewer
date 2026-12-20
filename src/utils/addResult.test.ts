import { expect, test } from 'vitest'
import { describeAddResult } from './addResult'

test('모두 새 도면이면 개수만 알림', () => {
  expect(describeAddResult({ added: 3, existing: 0, failed: 0, skipped: 0 })).toEqual({
    title: '도면 3개를 추가했어요',
    description: '',
  })
})

test('섞여 있으면 빠진 것과 이유를 함께 알림', () => {
  expect(describeAddResult({ added: 2, existing: 1, failed: 1, skipped: 2 })).toEqual({
    title: '도면 2개를 추가했어요',
    description:
      '이미 있는 도면 1개는 그대로 뒀어요. 1개는 열 수 없는 파일이에요. 2개는 DWG, DXF 파일이 아니라서 뺐어요.',
  })
})

test('추가한 것이 없으면 있는 도면이나 실패를 알림', () => {
  expect(describeAddResult({ added: 0, existing: 2, failed: 0, skipped: 0 }).title).toBe(
    '도면 2개가 이미 목록에 있어요',
  )
  expect(describeAddResult({ added: 0, existing: 0, failed: 2, skipped: 0 })).toEqual({
    title: '파일을 열 수 없어요',
    description: '목록에서 이유를 확인해 주세요.',
  })
})
