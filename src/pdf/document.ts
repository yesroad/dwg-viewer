import {
  getDocument,
  GlobalWorkerOptions,
  InvalidPDFException,
  PasswordResponses,
  type PDFDocumentProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs'
import { canFetch } from '@/engine/canFetch'
import { OpenError } from '@/engine/openError'
import { PdfResources } from './resources'

// legacy는 PDF.js가 조금 지난 브라우저용으로 함께 내는 빌드. 기본 빌드는 iOS 17~18에 없는 기능을 써서 열리지 않음
const WORKER_URL = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).href

GlobalWorkerOptions.workerSrc = WORKER_URL

type SubmitPassword = (password: string) => void

type Options = {
  content: ArrayBuffer
  // 비밀번호가 걸린 파일이면 부름. 넣은 비밀번호가 틀려도 다시 부름
  onLocked: (submit: SubmitPassword, isWrong: boolean) => void
  // 중단하면 PDF를 닫음. 여는 중이어도, 다 연 뒤여도 같음
  signal: AbortSignal
}

export async function openDocument({ content, onLocked, signal }: Options): Promise<PDFDocumentProxy> {
  signal.throwIfAborted()
  const task = getDocument({ data: content, useWorkerFetch: false, BinaryDataFactory: PdfResources })
  task.onPassword = (submit: SubmitPassword, reason: number) =>
    onLocked(submit, reason === PasswordResponses.INCORRECT_PASSWORD)
  signal.addEventListener('abort', () => void task.destroy(), { once: true })
  const pdf = await task.promise.catch(async (error: unknown) => {
    if (error instanceof InvalidPDFException) throw new OpenError('damaged', { cause: error })
    throw new OpenError((await canFetch(WORKER_URL)) ? 'unknown' : 'connection', { cause: error })
  })
  if (pdf.numPages === 0) throw new OpenError('damaged')
  return pdf
}
