// 글자 하나의 자리와 크기를 담은 4x4 행렬
export const MATRIX_SIZE = 16

// 글자를 나눠 묶는 칸의 한 변(문자 높이의 배수). 묶음 안의 자리는 32비트 실수라 칸이 넓을수록 크게 확대했을 때 글자가 어긋나고, 좁을수록 묶음이 늘어 메모리를 씀. 이 값에서 어긋남은 문자 높이의 1,000분의 1
const CELL_HEIGHTS = 32_768

// 엔진에 딸려 온 three의 타입은 가져올 수 없어, 쓰는 값만 적은 모양
export type Material = { uuid: string; clone: () => Material }
type GlyphKind = {
  geometry: { uuid: string }
  material: Material
  layerName: string
  ownerId: string
}

// 한 번에 그리는 같은 글자들
export type GlyphGroup = GlyphKind & {
  // 글자의 자리를 잰 기준점
  origin: number[]
  // 가장 큰 문자의 높이(도면 단위)
  height: number
  matrices: Float32Array
  // 글자마다 그 글자가 든 객체
  objectIds: string[]
}

function createGroup(kind: GlyphKind, origin: number[]): GlyphGroup {
  return { ...kind, origin, height: 0, matrices: new Float32Array(MATRIX_SIZE), objectIds: [] }
}

// 크기가 두 배 넘게 다른 문자는 따로 묶음. 칸의 크기를 문자 높이에 맞출 수 있고, 화면에서 점보다 작은 문자를 묶음째 거르기도 쉬움
export function addGlyphs(
  groups: Map<string, GlyphGroup>,
  matrices: readonly ArrayLike<number>[],
  kind: GlyphKind,
  objectId: string,
): void {
  for (const matrix of matrices) {
    // 세로 축의 길이가 문자 높이. 크기를 0으로 놓은 문자는 1로 봄
    const height = Math.hypot(matrix[4], matrix[5], matrix[6]) || 1
    const size = CELL_HEIGHTS * 2 ** Math.floor(Math.log2(height))
    const column = Math.floor(matrix[12] / size)
    const line = Math.floor(matrix[13] / size)
    const { geometry, material, layerName, ownerId } = kind
    const key = [geometry.uuid, material.uuid, layerName, ownerId, size, column, line].join('\0')
    const group = groups.get(key) ?? createGroup(kind, [(column + 0.5) * size, (line + 0.5) * size, matrix[14]])
    groups.set(key, group)

    const start = group.objectIds.length * MATRIX_SIZE
    if (start === group.matrices.length) {
      const { matrices: filled } = group
      group.matrices = new Float32Array(start * 2)
      group.matrices.set(filled)
    }
    group.matrices.set(matrix, start)
    // 큰 좌표가 32비트 실수로 잘리기 전에 기준점을 뺌
    group.origin.forEach((value, axis) => {
      group.matrices[start + 12 + axis] = matrix[12 + axis] - value
    })
    group.height = Math.max(group.height, height)
    group.objectIds.push(objectId)
  }
}
