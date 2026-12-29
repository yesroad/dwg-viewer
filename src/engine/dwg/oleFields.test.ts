import { expect, test } from 'vitest'
import { BitWriter } from '@/test/dwg'
import { BitReader } from './bitReader'
import { readOleFrame } from './oleFields'

// 네 모서리(왼쪽 위부터 시계 방향)의 x와 뒤에 이어지는 자료
function read(corners: number[], dataSize?: number) {
  const data = new BitWriter().byte(0x80).byte(0x55)
  for (const x of corners)
    data
      .double(x)
      .double(x + 1)
      .double(0)
  const bytes = data.byte(7).toBytes()
  const bits = new BitWriter().bitShort(2).bitShort(1)
  bits
    .bitLong(dataSize ?? bytes.length)
    .bytes(bytes)
    .byte(1)
  return readOleFrame(new BitReader(bits.toBytes()))
}

test('도면에 넣은 그림의 자료와 자리', () => {
  const frame = read([10, 30, 30, 10])

  expect(frame).toMatchObject({
    leftUpPoint: { x: 10, y: 11 },
    rightDownPoint: { x: 30, y: 31 },
    lockAspect: 1,
    oleObjectType: 2,
    tileModeDescriptor: 1,
    dataSize: 99,
  })
  expect(frame?.oleData.at(-1)).toBe(7)
})

test('자리가 다 적히지 않았거나 숫자가 아니거나 크기가 파일을 넘으면 파서가 읽음', () => {
  expect(read([10, 30, 30])).toBeUndefined()
  expect(read([10, 30, NaN, 10])).toBeUndefined()
  expect(read([10, 30, 30, 10], 0xffff)).toBeUndefined()
})
