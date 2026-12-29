import { expect, test } from 'vitest'
import { addGlyphs, type GlyphGroup, MATRIX_SIZE, type Material } from './glyphGroups'

const material: Material = { uuid: '재질', clone: () => material }
const KIND = { geometry: { uuid: '가' }, material, layerName: '0', ownerId: '모형' }

function createMatrix(x: number, y: number, height: number): number[] {
  return [height, 0, 0, 0, 0, height, 0, 0, 0, 0, height, 0, x, y, 0, 1]
}

test('같은 글자는 가까이 있고 크기가 비슷하면 한 묶음이 됨', () => {
  const groups = new Map<string, GlyphGroup>()
  const add = (matrices: number[][], objectId: string, kind = KIND) => addGlyphs(groups, matrices, kind, objectId)
  add([createMatrix(0, 0, 127), createMatrix(2_000_000, 0, 100), createMatrix(3_000_000, 0, 100)], 'A')
  add([createMatrix(0, 0, 100)], 'B')
  add([createMatrix(0, 0, 200)], '두 배')
  add([createMatrix(0, 0, 100)], '다른 글자', { ...KIND, geometry: { uuid: '나' } })
  add([createMatrix(0, 0, 100)], '다른 재질', { ...KIND, material: { ...material, uuid: '빨강' } })
  add([createMatrix(0, 0, 100)], '다른 레이어', { ...KIND, layerName: '1' })
  add([createMatrix(0, 0, 100)], '다른 배치', { ...KIND, ownerId: '배치' })

  expect(Array.from(groups.values(), ({ height, objectIds }) => [height, ...objectIds])).toEqual([
    [127, 'A', 'A', 'B'],
    [100, 'A'],
    [200, '두 배'],
    [100, '다른 글자'],
    [100, '다른 재질'],
    [100, '다른 레이어'],
    [100, '다른 배치'],
  ])
})

test('크기를 0으로 놓은 글자도 자리를 잃지 않음', () => {
  const groups = new Map<string, GlyphGroup>()
  addGlyphs(groups, [createMatrix(7, 8, 0)], KIND, 'A')

  const [{ origin, matrices }] = groups.values()
  expect([origin[0] + matrices[12], origin[1] + matrices[13]]).toEqual([7, 8])
})

test('좌표가 큰 도면에서도 글자의 자리가 문자 높이의 1,000분의 1보다 어긋나지 않음', () => {
  const places = [200_000_000.123, 200_000_001.456, 200_012_345.678].map((x) => [x, 550_000_000.987])
  const groups = new Map<string, GlyphGroup>()
  addGlyphs(
    groups,
    places.map(([x, y]) => createMatrix(x, y, 2.5)),
    KIND,
    'A',
  )

  const [{ origin, matrices }] = groups.values()
  places.forEach(([x, y], index) => {
    expect(Math.abs(origin[0] + matrices[index * MATRIX_SIZE + 12] - x)).toBeLessThan(0.0025)
    expect(Math.abs(origin[1] + matrices[index * MATRIX_SIZE + 13] - y)).toBeLessThan(0.0025)
  })
})
