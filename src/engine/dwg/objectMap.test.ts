import { expect, test } from 'vitest'
import { readObjectMap, writeObjectMap } from './objectMap'

test('여러 쪽으로 나뉘고 앞으로 되돌아가는 자리도 적은 그대로 읽음', () => {
  const handles = Uint32Array.from({ length: 3000 }, (_, index) => 1 + index * 3 + (index > 2000 ? 5_000_000 : 0))
  const offsets = Uint32Array.from(handles, (_, index) =>
    index % 7 === 0 ? 90_000_000 - index * 100 : 100 + index * 64,
  )
  const map = writeObjectMap({ handles, offsets })

  expect(readObjectMap(map, 0, map.length)).toEqual({ handles, offsets })
  // DWG 형식이 정한 한 쪽의 크기
  expect((map[0] << 8) | map[1]).toBeLessThanOrEqual(2040)
  expect(readObjectMap(map, 0, map.length - 2)).toBeUndefined()
})
