import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { createStore } from '@/engine/store'
import type { PdfTextLine } from '@/types/pdf'
import { createStage, type Target } from './stage'
import { readTextLines } from './text'
import { captureThumbnail } from './thumbnail'

type Options = {
  pdf: PDFDocumentProxy
  host: HTMLElement
  onError: (error: unknown) => void
  // 중단하면 읽던 글자를 버리고 화면을 비움
  signal: AbortSignal
}

// 연 PDF를 한 쪽씩 보여 주고, 넘기고, 찾음
export function createPages({ pdf, host, onError, signal }: Options) {
  const pageNumber = createStore(1)
  // 지금까지 읽은 글자와 읽은 쪽수
  const text = createStore<{ lines: PdfTextLine[]; readCount: number }>({ lines: [], readCount: 0 })
  const { track, show, getCanvas, close, ...stage } = createStage(host, onError)
  let isReading = false

  signal.addEventListener('abort', close, { once: true })

  // 쪽 전체를 다 그렸으면 true. 그리기 전에 또 넘기면 마지막 쪽만 그림
  const turnTo = async (next: number, target?: Target): Promise<boolean> => {
    if (next < 1 || next > pdf.numPages) return false
    pageNumber.set(next)
    // 파일이 일부만 깨져 있으면 그 쪽만 읽지 못함
    const page = await track(pdf.getPage(next)).catch((error: unknown) => {
      onError(error)
      return undefined
    })
    return !signal.aborted && pageNumber.getSnapshot() === next && show(page, target)
  }

  const readPage = async (number: number): Promise<PdfTextLine[]> => {
    try {
      const page = await pdf.getPage(number)
      const lines = await readTextLines(page)
      // 보고 있는 쪽의 자료는 다시 그릴 때 쓰므로 비우지 않음
      if (number !== pageNumber.getSnapshot()) page.cleanup()
      return lines
    } catch (error) {
      // 한 쪽이 깨져 있어도 나머지 쪽에서는 찾음. 읽는 사이에 PDF를 닫아도 여기로 옴
      if (!signal.aborted) console.warn(error)
      return []
    }
  }

  const waitDrawn = () =>
    new Promise<void>((resolve) => {
      const check = () => {
        if (stage.isDrawing.getSnapshot()) return
        unsubscribe()
        resolve()
      }
      const unsubscribe = stage.isDrawing.subscribe(check)
      check()
    })

  // 한꺼번에 읽으면 메모리가 모자라 한 쪽씩 차례로. 쪽을 그리는 동안 함께 읽으면 그 쪽이 한참 늦게 나와 기다림
  async function* readEachPage() {
    for (let number = 1; number <= pdf.numPages; number += 1) yield waitDrawn().then(() => readPage(number))
  }

  // 모든 쪽의 글자를 앞에서부터 읽음. 오래 걸릴 수 있어 처음 찾을 때 시작
  const readText = async () => {
    if (isReading) return
    isReading = true
    for await (const lines of readEachPage()) {
      if (signal.aborted) return
      const before = text.getSnapshot()
      text.set({ lines: [...before.lines, ...lines], readCount: before.readCount + 1 })
    }
  }

  return {
    ...stage,
    pageCount: pdf.numPages,
    pageNumber,
    text,
    turnTo,
    readText,
    moveToLine: (line: PdfTextLine, visibleRight: number) => turnTo(line.pageNumber, { line, visibleRight }),
    captureThumbnail: () => captureThumbnail(getCanvas()),
  }
}

export type PdfPages = ReturnType<typeof createPages>
