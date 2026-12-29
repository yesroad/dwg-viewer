const FIRST_SLOT_COUNT = 1024
// 이어진 핸들이 표의 칸에 고루 퍼지게 곱하는 값
const HASH_FACTOR = 0x9e3779b1

// 숫자로 적은 이름에서 줄 번호를 찾는 표. Map으로 두면 속도는 같은데 이름 20만 개에서 사파리의 메모리를 14MB 더 씀
export class RowIndex {
  // 값은 줄 번호에 1을 더한 것이고 0은 빈 칸
  private slots = new Uint32Array(FIRST_SLOT_COUNT)
  private count = 0
  private readonly readName: (row: number) => number

  constructor(readName: (row: number) => number) {
    this.readName = readName
  }

  // 없으면 -1
  find(name: number): number {
    return this.slots[this.findSlot(name)] - 1
  }

  // 이름을 이미 적어 둔 줄을 넣음. 같은 이름이 있으면 새 줄이 그 자리를 이어받음
  add(row: number): void {
    const slot = this.findSlot(this.readName(row))
    if (this.slots[slot] === 0) this.count++
    this.slots[slot] = row + 1
    if (this.count * 2 <= this.slots.length) return
    const rows = this.slots.filter((value) => value > 0)
    this.slots = new Uint32Array(this.slots.length * 2)
    for (const value of rows) this.slots[this.findSlot(this.readName(value - 1))] = value
  }

  // 이름이 적힌 칸. 없으면 새로 적을 칸. 곱한 값의 아래쪽 비트는 256씩 건너뛰는 핸들에서 몇 가지로 몰려 위쪽 비트를 씀
  private findSlot(name: number): number {
    const { length } = this.slots
    let slot = Math.imul(name, HASH_FACTOR) >>> (Math.clz32(length) + 1)
    while (this.slots[slot] > 0 && this.readName(this.slots[slot] - 1) !== name) slot = (slot + 1) % length
    return slot
  }
}
