import { Util, type PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { PdfTextLine, TextLine, TextPiece } from '@/types/pdf'
import { getPointsRegion } from '@/utils/region'
import { normalizeText } from '@/utils/searchText'
import { joinPieces } from '@/utils/textLines'

// 오토캐드는 SHX 폰트의 글자를 선으로 그리고, 원래 글은 이 이름의 주석으로 붙여 둠
const SHX_TEXT_TITLE = 'AutoCAD SHX Text'

type Comment = { titleObj?: { str: string }; contentsObj?: { str: string }; rect: number[] }

async function readPieces(page: PDFPageProxy): Promise<TextPiece[]> {
  const { transform } = page.getViewport({ scale: 1 })
  // 큰 용지의 PDF는 단위를 1pt보다 크게 잡기도 함
  const unit = Math.hypot(transform[0], transform[1])
  const { items } = await page.getTextContent()
  return items.flatMap((item) => {
    if (!('str' in item)) return []
    const [a, b, c, d, x, y] = Util.transform(transform, item.transform)
    return {
      text: item.str,
      start: { x, y },
      angle: Math.atan2(b, a),
      width: item.width * unit,
      height: Math.hypot(c, d),
    }
  })
}

async function readShxLines(page: PDFPageProxy): Promise<TextLine[]> {
  const viewport = page.getViewport({ scale: 1 })
  const toPoint = (pdfX: number, pdfY: number) => {
    const [x, y] = viewport.convertToViewportPoint(pdfX, pdfY)
    return { x, y }
  }
  const comments: Comment[] = await page.getAnnotations()
  return comments.flatMap(({ titleObj, contentsObj, rect: [left, bottom, right, top] }) => {
    const region = getPointsRegion([toPoint(left, bottom), toPoint(right, top)])
    if (titleObj?.str !== SHX_TEXT_TITLE || !contentsObj?.str || !region) return []
    return { text: contentsObj.str, region, letterHeight: Math.min(region.width, region.height) }
  })
}

export async function readTextLines(page: PDFPageProxy): Promise<PdfTextLine[]> {
  const [pieces, shxLines] = await Promise.all([readPieces(page), readShxLines(page)])
  return [...joinPieces(pieces), ...shxLines].map(({ text, region, letterHeight }, index) => ({
    id: `${page.pageNumber}-${index}`,
    pageNumber: page.pageNumber,
    text,
    region,
    letterHeight,
    searchKey: normalizeText(text),
  }))
}
