import { expect, test } from 'vitest'
import { isKept, keepDrawing, takeKeptDrawing } from './keptDrawing'

test('같은 도면은 닫지 않고 넘겨받고, 다른 도면을 열면 남겨 둔 도면을 닫는다', () => {
  const controller = new AbortController()
  keepDrawing({ hash: 'a', controller })
  expect(takeKeptDrawing('a')).toBe(controller)
  expect(controller.signal.aborted).toBe(false)

  keepDrawing({ hash: 'a', controller })
  expect(takeKeptDrawing('b')).toBeNull()
  expect(controller.signal.aborted).toBe(true)
  expect(isKept('a')).toBe(false)
})
