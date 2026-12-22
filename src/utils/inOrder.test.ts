import { expect, test } from 'vitest'
import { mapInOrder } from './inOrder'

test('앞의 일이 끝난 뒤에 다음 일을 시작하고 결과는 받은 순서대로', async () => {
  const log: string[] = []
  const result = await mapInOrder([30, 10, 20], async (delay, index) => {
    log.push(`시작 ${index}`)
    await new Promise((resolve) => setTimeout(resolve, delay))
    log.push(`끝 ${index}`)
    return delay * 2
  })
  expect(result).toEqual([60, 20, 40])
  expect(log).toEqual(['시작 0', '끝 0', '시작 1', '끝 1', '시작 2', '끝 2'])
})
