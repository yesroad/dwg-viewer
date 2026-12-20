// @vitest-environment node
import { expect, test } from 'vitest'
import { hashContent } from './contentHash'

test('내용의 SHA-256을 16진수 문자열로 돌려줌', async () => {
  const content = new TextEncoder().encode('abc').buffer
  expect(await hashContent(content)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})
