import { expect, test } from 'vitest'
import { BitWriter } from '@/test/dwg'
import { BitReader } from './bitReader'

const read = (write: (bits: BitWriter) => void) => {
  const bits = new BitWriter()
  write(bits)
  return new BitReader(bits.toBytes())
}

// 앞에서부터 낮은 자리 바이트
const toBytes = (value: number) => new Uint8Array(Float64Array.of(value).buffer)

test('바이트의 중간에서 시작하는 값도 읽음', () => {
  const reader = read((bits) => bits.add(5, 3).uint32(0xfedcba98).double(-0.1).add(1, 1).uint16(0x8001))
  reader.position = 3

  expect(reader.uint32()).toBe(0xfedcba98)
  expect(reader.double()).toBe(-0.1)
  expect(reader.bit()).toBe(1)
  expect(reader.uint16()).toBe(0x8001)
})

test('자주 나오는 값의 줄임 표기', () => {
  const reader = read((bits) =>
    bits.add(1, 2).byte(200).add(2, 2).add(3, 2).add(1, 2).byte(9).add(2, 2).add(1, 2).add(2, 2),
  )

  expect([reader.bitShort(), reader.bitShort(), reader.bitShort()]).toEqual([200, 0, 256])
  expect([reader.bitLong(), reader.bitLong()]).toEqual([9, 0])
  expect([reader.bitDouble(), reader.bitDouble()]).toEqual([1, 0])
})

test('앞의 값과 다른 바이트만 적은 실수', () => {
  const base = 12_345.678
  const near = 12_345.679
  const far = 12_399.5
  const reader = read((bits) => {
    bits.add(0, 2).add(1, 2).bytes(toBytes(near).subarray(0, 4))
    bits.add(2, 2).bytes(toBytes(far).subarray(4, 6)).bytes(toBytes(far).subarray(0, 4))
    bits.add(3, 2).double(-7)
  })

  expect(reader.doubleFrom(base)).toBe(base)
  expect(reader.doubleFrom(base)).toBe(near)
  expect(reader.doubleFrom(base)).toBe(far)
  expect(reader.doubleFrom(base)).toBe(-7)
})

test('핸들은 그대로 적거나 제 핸들에서 떨어진 만큼만 적음', () => {
  const reader = read((bits) =>
    bits.handle(0x1234, 5).add(6, 4).add(0, 4).add(8, 4).add(0, 4).handle(3, 10).handle(3, 12),
  )

  expect([1, 2, 3, 4, 5].map(() => reader.handle(0x100))).toEqual([0x1234, 0x101, 0xff, 0x103, 0xfd])
})
