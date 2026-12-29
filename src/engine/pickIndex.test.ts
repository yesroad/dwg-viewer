import { expect, test } from 'vitest'
import { PickIndex } from './pickIndex'

const box = (minX: number, minY: number, maxX: number, maxY: number) => ({ minX, minY, maxX, maxY })
const item = (id: string, minX: number, minY: number, maxX: number, maxY: number) => ({
  id,
  ...box(minX, minY, maxX, maxY),
})
// 세로로 늘어선 부분
const createParts = (count: number, x: number) =>
  Array.from({ length: count }, (_, order) => item(`${order}`, x, order, x, order))
const listIds = (index: PickIndex, area: ReturnType<typeof box>) => index.search(area).map(({ id }) => id)
// 0부터 2999까지 한 칸에 하나씩 놓인 객체. 한 번에 돌려주는 수를 넘지 않게 나눠 찾음
const listRow = (index: PickIndex, y: number) =>
  Array.from({ length: 30 }, (_, part) => listIds(index, box(part * 100, y, part * 100 + 99, y))).flat()

test('객체가 많아도 닿은 것만 찾고, 지우거나 옮긴 객체는 새 자리에서만 찾음', () => {
  const index = new PickIndex()
  const handles = Array.from({ length: 3000 }, (_, order) => (order * order + 1).toString(16).toUpperCase())
  handles.forEach((handle, order) => index.insert(item(handle, order, 0, order, 1)))
  expect(listIds(index, box(2047.5, 0, 2049.5, 0))).toEqual(handles.slice(2048, 2050))

  handles.forEach((handle, order) => index.insert(item(handle, order, 5, order, 6)))
  expect(listRow(index, 1)).toEqual([])
  expect(listRow(index, 5)).toEqual(handles)

  const [first, second] = handles
  index.removeById(first)
  expect(listIds(index, box(0, 5, 1, 5))).toEqual([second])
  expect(index.getRootById(first)).toBeUndefined()
  expect(index.getRootById(second)).toEqual(item(second, 1, 5, 1, 6))
  index.insert(item(first, -1, 0, -1, 0))
  expect(listIds(index, box(-1, 0, -1, 0))).toEqual([first])
})

test('핸들이 아닌 이름도 그대로 돌려줌', () => {
  const index = new PickIndex()
  const names = ['A/1', '0A', 'a', '', '미리보기']
  names.forEach((name, order) => index.insert(item(name, order, 0, order, 0)))

  expect(listIds(index, box(0, 0, 9, 9))).toEqual(names)
  index.removeById('0A')
  expect(listIds(index, box(0, 0, 9, 9))).toEqual(['A/1', 'a', '', '미리보기'])
})

test('부분이 있는 객체는 닿은 부분만 함께 돌려주고, 이름이 겹치는 부분에는 번호를 붙임', () => {
  const index = new PickIndex()
  index.ensureChildIndex('A', [item('1', 0, 0, 1, 1), item('1', 5, 5, 6, 6), item('2', Infinity, 0, -Infinity, 0)])

  expect(index.hasChildIndex('A')).toBe(true)
  expect(index.search(box(5, 5, 5, 5))).toEqual([{ ...item('A', 0, 0, 6, 6), children: [item('1#1', 5, 5, 6, 6)] }])
  index.ensureChildIndex('B', [item('1', Infinity, Infinity, -Infinity, -Infinity)])
  expect(index.hasChildIndex('B')).toBe(false)
  // 부분 사이의 빈 곳
  expect(index.search(box(3, 3, 3, 3))).toEqual([{ ...item('A', 0, 0, 6, 6), children: [] }])
})

test('부분의 목록을 바꿔도 다른 객체의 부분과 섞이지 않음', () => {
  const index = new PickIndex()
  index.ensureChildIndex('A', createParts(2, 0))
  index.ensureChildIndex('A', createParts(3, 0))
  index.ensureChildIndex('B', createParts(2, 1))
  index.ensureChildIndex('C', createParts(2, 2))
  index.removeById('B')
  index.ensureChildIndex('D', createParts(2, 3))

  const countParts = () =>
    index.search(box(-9, -9, 9, 9)).map(({ id, children }) => [id, children?.map(({ minX }) => minX)])
  expect(countParts()).toEqual([
    ['A', [0, 0, 0]],
    ['C', [2, 2]],
    ['D', [3, 3]],
  ])
})

test('닿은 것이 많으면 가까운 것부터 100개만 돌려줌. 누른 자리를 덮은 것은 세지 않고 모두 남김', () => {
  const index = new PickIndex()
  const area = box(-999, -999, 999, 999)
  for (let order = 300; order > 0; order--) index.insert(item(`R${order}`, order, -1, order, 1))
  for (let order = 1; order <= 150; order++) index.insert(item(`W${order}`, -order, -order, order, order))

  const ids = listIds(index, area)
  expect(ids.filter((id) => id.startsWith('W'))).toHaveLength(150)
  expect(ids.filter((id) => id.startsWith('R'))).toEqual(Array.from({ length: 100 }, (_, order) => `R${100 - order}`))
})

test('부분은 닿은 객체의 것을 모두 합쳐 가까운 것부터 100개', () => {
  const index = new PickIndex()
  const parts = Array.from({ length: 80 }, (_, order) => item(`${order + 1}`, order + 1, 0, order + 1, 0))
  index.ensureChildIndex('A', parts)
  index.insert(item('B', 0.5, 1, 160.5, 1))
  index.setLazyChildSource('B', {
    boxes: parts,
    matrix: { elements: [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1, 0, 0.5, 1, 0, 1] },
  })

  // A의 부분은 1부터 80까지, B의 부분은 2.5부터 두 칸씩 놓여 있음
  const [a, b] = index.search(box(-999, -999, 999, 999))
  expect([a.children?.length, b.children?.length]).toEqual([67, 33])
})

test('같은 블록을 놓은 객체는 블록의 상자를 놓인 자리로 옮겨 봄. 따로 받은 상자가 있으면 그것이 먼저', () => {
  const index = new PickIndex()
  // 90도 돌려 (100, 0)에 놓음
  const matrix = { elements: [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 100, 0, 0, 1] }
  index.insert(item('A', 90, 0, 100, 20))
  index.setLazyChildSource('A', { boxes: [item('1', 0, 0, 20, 10)], matrix })

  expect(index.search(box(95, 5, 95, 5))).toMatchObject([{ children: [item('1', 90, 0, 100, 20)] }])
  index.ensureChildIndex('A', [item('2', 90, 0, 91, 1)])
  expect(index.search(box(90, 0, 90, 0))).toMatchObject([{ children: [item('2', 90, 0, 91, 1)] }])
  index.removeById('A')
  index.insert(item('A', 90, 0, 100, 20))
  expect(index.search(box(95, 5, 95, 5))).toEqual([item('A', 90, 0, 100, 20)])
  index.clear()
  expect(index.hasChildIndex('A')).toBe(false)
  expect(listIds(index, box(0, 0, 100, 100))).toEqual([])
})
