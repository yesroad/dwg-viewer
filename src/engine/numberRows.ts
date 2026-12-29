export const ROWS_PER_CHUNK = 1024

// 숫자를 정해진 개수씩 한 줄로 적는 표. 배열 하나를 늘려 가면 옮기는 동안 두 벌이 있게 되므로 조각을 덧붙임
export class NumberRows {
  length = 0
  private readonly width: number
  private readonly chunks: Float64Array[] = []

  constructor(width: number) {
    this.width = width
  }

  // 빈 줄을 덧붙이고 그 첫 줄의 번호를 돌려줌
  add(count: number): number {
    const first = this.length
    this.length += count
    while (this.chunks.length * ROWS_PER_CHUNK < this.length) {
      this.chunks.push(new Float64Array(ROWS_PER_CHUNK * this.width))
    }
    return first
  }

  // 줄 수십만 개를 훑을 때마다 줄을 객체로 만들지 않게 하나씩 읽음
  read(row: number, column: number): number {
    return this.chunks[Math.floor(row / ROWS_PER_CHUNK)][(row % ROWS_PER_CHUNK) * this.width + column]
  }

  // column부터 차례로 적음
  write(row: number, column: number, values: readonly number[]): void {
    this.chunks[Math.floor(row / ROWS_PER_CHUNK)].set(values, (row % ROWS_PER_CHUNK) * this.width + column)
  }
}
