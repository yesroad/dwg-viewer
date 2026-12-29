import { expect, test } from 'vitest'
import { runInSlices } from './runInSlices'

function* spend(milliseconds: number): Generator<void, string> {
  const end = performance.now() + milliseconds
  while (performance.now() < end) yield
  return '끝'
}

test('오래 걸리는 계산 사이에 다른 일이 끼어들고, 계산한 값을 돌려줌', async () => {
  const order: string[] = []
  setTimeout(() => order.push('다른 일'))
  order.push(await runInSlices(spend(120)))

  expect(order).toEqual(['다른 일', '끝'])
})
