import {
  AcApDocManager,
  acapFindHitBox,
  acapFindText,
  type AcApFindLayoutHit,
  acapMTextToPlainText,
  acapNormalizeFindText,
} from '@mlightcad/cad-simple-viewer'
import {
  AcDbBlockReference,
  AcDbMLeader,
  AcDbMText,
  AcDbTable,
  AcDbText,
  AcGeBox2d,
  AcGePoint3d,
} from '@mlightcad/data-model'
import type { Box } from '@/types/engine'
import { includesText, normalizeText, removeFormatCodes } from '@/utils/searchText'
import { getTextView } from '@/utils/textView'
import { switchLayout } from './layout'
import { getSearchedDatabase } from './searchedDatabase'
import { getFittedPixelSize, layoutState } from './status'
import { findTextBox } from './textBatch'

export type TextMatch = AcApFindLayoutHit

const ONE_LINE_KINDS = new Set<TextMatch['kind']>(['text', 'attribute', 'block'])

// 띄어쓰기를 구분하지 않고 찾으므로 순서에서도 구분하지 않음
const collator = new Intl.Collator('ko', { numeric: true, ignorePunctuation: true })

// 엔진이 준 글은 ㎡가 m2로, ㈜가 (주)로 풀려 있어, 보여 줄 글은 원문에서 다시 읽음
function readText({ kind, text, textEntityId }: TextMatch): string {
  if (!ONE_LINE_KINDS.has(kind)) return text
  const id = textEntityId.slice(textEntityId.lastIndexOf('/') + 1)
  const entity = AcApDocManager.instance.curDocument.database.getObjectById(id)
  return entity instanceof AcDbText ? removeFormatCodes(entity.textString) : text
}

// 도면 전체에서 찾음. firstLayoutId의 결과를 맨 앞에 두고, 나머지는 탭 순서
export function findTexts(query: string, firstLayoutId: string): TextMatch[] {
  // 엔진은 글자 사이의 공백을 구분함. 첫 글자가 든 문자를 모두 받아 공백 없이 다시 맞춰 봄
  const [firstLetter] = normalizeText(query)
  if (!firstLetter) return []

  const letter = acapNormalizeFindText(firstLetter)
  // 한 줄 문자의 서식 코드(%%)는 엔진이 풀어 보게 둠
  const isMatch = (text: string, isMText: boolean) =>
    acapNormalizeFindText(isMText ? acapMTextToPlainText(text) : text).includes(letter) ||
    (!isMText && text.includes('%%'))
  const database = getSearchedDatabase(AcApDocManager.instance.curDocument.database, isMatch)
  const { hits } = acapFindText(database, firstLetter, { currentLayoutId: firstLayoutId, maxResults: Infinity })
  for (const hit of hits) hit.text = readText(hit)

  const layoutOrder = [firstLayoutId, ...layoutState.getSnapshot().layouts.map(({ id }) => id)]
  return hits
    .filter(({ text }) => includesText(text, query))
    .toSorted(
      (a, b) => layoutOrder.indexOf(a.layoutId) - layoutOrder.indexOf(b.layoutId) || collator.compare(a.text, b.text),
    )
}

// 글자의 실제 높이. 블록 안의 문자는 블록의 배율을 곱하고, 치수와 표처럼 문자 객체가 따로 없으면 0
function getLetterHeight({ textEntityId }: TextMatch): number {
  const { database } = AcApDocManager.instance.curDocument
  let scale = 1
  for (const id of textEntityId.split('/')) {
    const entity = database.getObjectById(id)
    if (entity instanceof AcDbBlockReference) scale *= Math.abs(entity.scaleFactors.y)
    if (entity instanceof AcDbText || entity instanceof AcDbMText) return entity.height * scale
    if (entity instanceof AcDbMLeader) return entity.textHeight
  }
  return 0
}

// 문자가 다 들어가는 범위. 실제로 그려진 범위를 아는 것은 블록과 치수 밖의 문자뿐. 나머지는 엔진이 어림한 값이 글자 폭의 절반 넘게 어긋나기도 해, 넉넉히 넓힌 범위를 씀
function getTextBox(match: TextMatch): Box {
  const { database } = AcApDocManager.instance.curDocument
  const drawnBox = findTextBox(match.textEntityId)
  if (drawnBox) return drawnBox

  const box = acapFindHitBox(database, match.layoutId, match)
  const owner = database.getObjectById(match.entityId)
  if (!(owner instanceof AcDbTable) || !match.extents) return box
  // 표 안의 문자는 표의 기준점에서 잰 값으로 나와, 표가 놓인 자리로 옮김
  const corners = [box.min, box.max].map(({ x, y }) => new AcGePoint3d(x, y, 0).applyMatrix4(owner.blockTransform))
  return new AcGeBox2d().setFromPoints(corners)
}

// visibleRight는 도면이 서랍에 가리지 않고 보이는 오른쪽 끝(창의 왼쪽부터 px)
export async function moveToText(match: TextMatch, visibleRight: number): Promise<void> {
  const { curView } = AcApDocManager.instance
  if (match.layoutId !== curView.activeLayoutBtrId) await switchLayout(match.layoutId)

  const canvas = curView.canvas.getBoundingClientRect()
  const { min, max } = getTextView({
    textBox: getTextBox(match),
    letterHeight: getLetterHeight(match),
    canvas,
    coveredWidth: Math.max(0, canvas.right - visibleRight),
    fittedPixelSize: getFittedPixelSize(),
  })
  curView.zoomTo(new AcGeBox2d(min, max), 1)
}
