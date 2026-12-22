import type { Point } from '@/types/engine'
import type { TextLine, TextPiece } from '@/types/pdf'
import { getPointsRegion } from './region'

// 아래는 모두 글자 높이의 배수
// 이보다 벌어지면 다른 글로 봄. "사 무 실"처럼 띄워 쓴 실명은 잇고, 표의 칸은 나누는 간격
const MAX_GAP = 2
const SPACE_GAP = 0.2
const MAX_SHIFT = 0.5
// 글자가 놓인 줄 아래로 내려오는 부분
const DESCENT = 0.2

const MAX_TURN = 0.02

// 글자가 이어지는 방향으로 along, 글자의 아래쪽으로 across만큼 옮긴 자리
function move({ start, angle }: TextPiece, along: number, across: number): Point {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return { x: start.x + cos * along - sin * across, y: start.y + sin * along + cos * across }
}

// 앞 조각의 끝에서 다음 조각의 시작까지 벌어진 길이. 이어지는 글이 아니면 null
function getGap(before: TextPiece, after: TextPiece): number | null {
  const end = move(before, before.width, 0)
  const [x, y] = [after.start.x - end.x, after.start.y - end.y]
  const [cos, sin] = [Math.cos(before.angle), Math.sin(before.angle)]
  const along = x * cos + y * sin
  const across = y * cos - x * sin
  const isAligned = Math.abs(before.angle - after.angle) < MAX_TURN && Math.abs(across) < before.height * MAX_SHIFT
  return isAligned && along > -before.height * MAX_SHIFT && along < before.height * MAX_GAP ? along : null
}

function toLine(pieces: TextPiece[]): TextLine | undefined {
  const text = pieces.reduce((joined, piece, index) => {
    const gap = index > 0 ? getGap(pieces[index - 1], piece) : null
    return gap !== null && gap > piece.height * SPACE_GAP ? `${joined} ${piece.text}` : joined + piece.text
  }, '')
  const corners = pieces.flatMap((piece) =>
    [0, piece.width].flatMap((along) =>
      [-piece.height, piece.height * DESCENT].map((across) => move(piece, along, across)),
    ),
  )
  const region = getPointsRegion(corners)
  return region && { text, region, letterHeight: Math.max(...pieces.map(({ height }) => height)) }
}

// PDF는 한 줄을 낱말이나 글자 단위로 나눠 적으므로, 이어 쓴 조각을 한 줄로 이음
export function joinPieces(pieces: TextPiece[]): TextLine[] {
  const groups: TextPiece[][] = []
  for (const piece of pieces) {
    if (piece.text.trim() === '') continue
    const group = groups.at(-1)
    const last = group?.at(-1)
    if (group && last && getGap(last, piece) !== null) group.push(piece)
    else groups.push([piece])
  }
  return groups.map(toLine).filter((line) => line !== undefined)
}
