import type * as PdfLibModule from 'pdf-lib'
import type { PDFDocument, PDFObject } from 'pdf-lib'
import type { SheetLayout } from '@/types/export'
import { placeSheetPages } from '@/utils/sheetPages'

type PdfLib = typeof PdfLibModule

// 쪽을 그림으로 넣을 때 pdf-lib이 원래 쪽을 통째로 복사해 두고 쓰지 않아, 파일이 그린 내용만큼 커지는 문제. 어디서도 가리키지 않는 것을 지움
function removeUnused({ context }: PDFDocument, { PDFRef, PDFDict, PDFArray, PDFStream }: PdfLib) {
  const used = new Set<string>()
  const visit = (value: PDFObject | undefined) => {
    if (value instanceof PDFRef) {
      if (used.has(value.tag)) return
      used.add(value.tag)
      visit(context.lookup(value))
    } else if (value instanceof PDFDict) {
      for (const [, item] of value.entries()) visit(item)
    } else if (value instanceof PDFArray) {
      for (const item of value.asArray()) visit(item)
    } else if (value instanceof PDFStream) {
      visit(value.dict)
    }
  }
  visit(context.trailerInfo.Root)
  visit(context.trailerInfo.Info)
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!used.has(ref.tag)) context.delete(ref)
  }
}

// 한 번에 그린 쪽을 장마다 한 쪽으로. 그린 내용은 파일 안에 한 번만 두고 쪽마다 그 장 자리만 보이게 놓음
export async function splitSheetPages(bytes: Uint8Array, layout: SheetLayout, title: string): Promise<Blob> {
  const pdfLib = await import('pdf-lib')
  const { PDFDocument } = pdfLib
  const [source, output] = await Promise.all([PDFDocument.load(bytes), PDFDocument.create()])
  output.setTitle(title)
  const [whole] = await output.embedPdf(source, [0])
  for (const { width, height, x, y, scale } of placeSheetPages(whole.width, whole.height, layout)) {
    output.addPage([width, height]).drawPage(whole, { x, y, xScale: scale, yScale: scale })
  }
  // 그림으로 넣은 쪽은 저장할 때 만들어져, 쓰지 않는 것은 그 뒤에 가려냄
  await output.flush()
  removeUnused(output, pdfLib)
  const saved = await output.save()
  // 받은 배열의 타입이 공유 메모리까지 품고 있어 Blob이 받는 보통 배열로 복사
  return new Blob([saved.slice()], { type: 'application/pdf' })
}
