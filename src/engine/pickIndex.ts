import { NumberRows, ROWS_PER_CHUNK } from './numberRows'
import {
  type Box,
  getUnion,
  isCrossing,
  isDrawn,
  type Item,
  keepNear,
  listSharedParts,
  moveBox,
  numberParts,
  type SharedParts,
} from './pickBox'
import { RowIndex } from './rowIndex'

// 한 줄에 적는 숫자: 왼쪽, 아래, 오른쪽, 위, 이름. 객체의 줄에는 부분의 첫 줄과 수를 덧붙임
const NAME = 4
const FIRST_PART = 5
const PART_COUNT = 6
const PART_WIDTH = 5
const OBJECT_WIDTH = 7
const REMOVED = [NaN, NaN, NaN, NaN]

function readBox(rows: NumberRows, row: number): Box {
  return { minX: rows.read(row, 0), minY: rows.read(row, 1), maxX: rows.read(row, 2), maxY: rows.read(row, 3) }
}

// 배치 하나에 그린 것을 누른 자리로 찾는 목록. 엔진의 것은 객체와 그 부분(블록과 치수 안의 선, 글자)마다 상자를 객체로 두어, 치수가 수만 개인 도면에서 상자 80만 개가 메모리 80MB를 차지함. 숫자로 적어 두고 찾을 때만 객체로 만듦.
// 엔진의 배치가 부르는 함수 가운데 이 앱에서 쓰이는 것만 있음. 뺀 것은 메모리 기록(getStats), 도면에 맞춰 보기 명령(allForSmartExtents, allForSmartExtentsAsync), 상자를 끌어 고르는 방식(selectionMode)
export class PickIndex {
  private objects = new NumberRows(OBJECT_WIDTH)
  private parts = new NumberRows(PART_WIDTH)
  // 비어 있는 parts의 자리. 줄 수마다 첫 줄의 번호를 모음
  private readonly freeParts = new Map<number, number[]>()
  // objects의 조각마다의 범위. 누른 자리와 먼 조각은 넘김
  private bounds: Box[] = []
  // 이름으로 objects의 줄을 찾는 표
  private rows = this.createRowIndex()
  private readonly sharedParts = new Map<string, SharedParts>()
  // 핸들로 적을 수 없는 이름(번호를 붙인 것, 빈 것). 표에는 -1부터 거꾸로 센 순서를 적음
  private readonly names: string[] = []
  private readonly nameNumbers = new Map<string, number>()

  insert({ minX, minY, maxX, maxY, id }: Item): void {
    const name = this.toNumber(id)
    const found = this.rows.find(name)
    const row = found < 0 ? this.objects.add(1) : found
    this.objects.write(row, 0, [minX, minY, maxX, maxY, name])
    if (found < 0) this.rows.add(row)
    const chunk = Math.floor(row / ROWS_PER_CHUNK)
    const added = { minX, minY, maxX, maxY }
    this.bounds[chunk] = this.bounds[chunk] ? getUnion([this.bounds[chunk], added]) : added
  }

  // 부분의 상자까지 넣음
  ensureChildIndex(id: string, boxes: readonly Item[]): void {
    const parts = boxes.filter(isDrawn)
    if (parts.length === 0) return
    this.insert({ ...getUnion(parts), id })
    const first = this.moveParts(this.findRow(id), parts.length)
    numberParts(parts).forEach(({ minX, minY, maxX, maxY, id: part }, index) => {
      this.parts.write(first + index, 0, [minX, minY, maxX, maxY, this.toNumber(part)])
    })
  }

  createChildIndex({ objectId, wcsChildBoxes }: { objectId: string; wcsChildBoxes: readonly Item[] }): void {
    this.ensureChildIndex(objectId, wcsChildBoxes)
  }

  setLazyChildSource(id: string, source: SharedParts): void {
    this.sharedParts.set(id, source)
  }

  // 도면에 맞춰 보기 명령 하나에만 쓰이는 표시. 이 앱에는 없는 명령
  markSmartExtentsRootOnly(): void {}

  removeById(id: string): void {
    this.sharedParts.delete(id)
    const row = this.findRow(id)
    if (row < 0) return
    this.objects.write(row, 0, REMOVED)
    this.moveParts(row, 0)
  }

  clear(): void {
    this.objects = new NumberRows(OBJECT_WIDTH)
    this.parts = new NumberRows(PART_WIDTH)
    this.freeParts.clear()
    this.bounds = []
    this.rows = this.createRowIndex()
    this.sharedParts.clear()
  }

  hasChildIndex(id: string): boolean {
    const row = this.findRow(id)
    return this.sharedParts.has(id) || (row >= 0 && this.objects.read(row, PART_COUNT) > 0)
  }

  getRootById(id: string): Item | undefined {
    const row = this.findRow(id)
    if (row < 0) return undefined
    const root = readBox(this.objects, row)
    return isDrawn(root) ? { ...root, id } : undefined
  }

  // 부분이 있는 객체는 닿은 부분도 함께 돌려줌. 닿은 부분이 없으면 엔진이 고르지 않음
  search(box: Box): (Item & { children?: Item[] })[] {
    const hits = keepNear(this.findRows(box), box).map(({ row, minX, minY, maxX, maxY }) => {
      const id = this.toId(this.objects.read(row, NAME))
      return { minX, minY, maxX, maxY, id, children: this.findParts(row, id, box) }
    })
    const parts = hits.flatMap(({ children = [] }) => children)
    const near = new Set(keepNear(parts, box))
    for (const hit of hits) hit.children = hit.children?.filter((part) => near.has(part))
    return hits
  }

  private findRows(box: Box): (Box & { row: number })[] {
    const found: (Box & { row: number })[] = []
    this.bounds.forEach((bounds, chunk) => {
      if (!isCrossing(bounds, box)) return
      const end = Math.min((chunk + 1) * ROWS_PER_CHUNK, this.objects.length)
      for (let row = chunk * ROWS_PER_CHUNK; row < end; row++) {
        const root = readBox(this.objects, row)
        if (isCrossing(root, box)) found.push({ ...root, row })
      }
    })
    return found
  }

  // 놓인 자리에 맞춘 상자를 따로 받은 객체는 그것이 먼저
  private findParts(row: number, id: string, box: Box): Item[] | undefined {
    const first = this.objects.read(row, FIRST_PART)
    const count = this.objects.read(row, PART_COUNT)
    const shared = this.sharedParts.get(id)
    const found: Item[] = []
    if (count > 0) {
      for (let part = first; part < first + count; part++) {
        const placed = readBox(this.parts, part)
        if (isCrossing(placed, box)) found.push({ ...placed, id: this.toId(this.parts.read(part, NAME)) })
      }
      return found
    }
    if (!shared || listSharedParts(shared).length === 0) return undefined
    for (const part of listSharedParts(shared)) {
      const placed = moveBox(part, shared.matrix)
      if (isCrossing(placed, box)) found.push({ ...placed, id: part.id })
    }
    return found
  }

  // 객체의 부분이 놓이는 첫 줄. 엔진은 블록과 치수의 선을 먼저 그려 넣고, 문자를 그린 뒤에 문자까지 더한 목록으로 바꿈. 앞의 자리는 다른 객체가 씀
  private moveParts(row: number, count: number): number {
    const first = this.objects.read(row, FIRST_PART)
    const oldCount = this.objects.read(row, PART_COUNT)
    if (count === oldCount) return first
    const free = this.freeParts.get(oldCount)
    if (free) free.push(first)
    else if (oldCount > 0) this.freeParts.set(oldCount, [first])
    const moved = this.freeParts.get(count)?.pop() ?? this.parts.add(count)
    this.objects.write(row, FIRST_PART, [moved, count])
    return moved
  }

  private createRowIndex(): RowIndex {
    return new RowIndex((row) => this.objects.read(row, NAME))
  }

  // 없으면 -1
  private findRow(id: string): number {
    return this.rows.find(this.toNumber(id))
  }

  private toNumber(id: string): number {
    const handle = parseInt(id, 16)
    if (handle >= 0 && this.toId(handle) === id) return handle
    const found = this.nameNumbers.get(id)
    if (found !== undefined) return found
    const added = -this.names.push(id)
    this.nameNumbers.set(id, added)
    return added
  }

  private toId(name: number): string {
    return name < 0 ? this.names[-name - 1] : name.toString(16).toUpperCase()
  }
}
