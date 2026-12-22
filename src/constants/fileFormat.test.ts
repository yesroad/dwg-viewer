import { afterEach, expect, test, vi } from 'vitest'

const toContent = (text: string) => new TextEncoder().encode(text).buffer

// 켜고 끄는 값은 파일을 불러올 때 정해져, 값을 바꾼 뒤 새로 불러옴
async function loadWith(pdfView: 'on' | 'off') {
  vi.stubEnv('PDF_VIEW', pdfView)
  vi.resetModules()
  return {
    ...(await import('./fileFormat')),
    ...(await import('@/utils/drawingFile')),
    ...(await import('@/utils/addResult')),
  }
}

afterEach(() => vi.unstubAllEnvs())

test('PDF 열어 보기를 끄면 DWG, DXF만 고르고 열며, 안내에도 PDF가 없음', async () => {
  const app = await loadWith('off')
  expect(app.DRAWING_FILE_ACCEPT).toBe('.dwg,.dxf')
  expect(app.isDrawingFile('평면도.pdf')).toBe(false)
  expect(app.readDrawingHeader(toContent('%PDF-1.7\n'))).toBeNull()
  expect(app.UNSUPPORTED_CONTENT_TEXT).toMatch(/^DWG나 DXF 형식의 내용이 아니에요/)
  expect(app.describeAddResult({ added: 1, existing: 0, failed: 0, skipped: 1 }).description).toBe(
    '1개는 DWG, DXF 파일이 아니라서 뺐어요.',
  )
})

test('켜면 PDF도 고르고, 안내에도 함께 적음', async () => {
  const app = await loadWith('on')
  expect(app.DRAWING_FILE_ACCEPT).toBe('.dwg,.dxf,.pdf,application/octet-stream')
  expect(app.isDrawingFile('평면도.PDF')).toBe(true)
  expect(app.getNamedFormat('평면도.PDF')).toBe('pdf')
  expect(app.UNSUPPORTED_CONTENT_TEXT).toMatch(/^DWG, DXF, PDF 형식의 내용이 아니에요/)
  expect(app.describeAddResult({ added: 1, existing: 0, failed: 0, skipped: 1 }).description).toBe(
    '1개는 DWG, DXF, PDF 파일이 아니라서 뺐어요.',
  )
})

test('켜면 PDF를 내용으로 알아봄. 앞에 다른 글자가 조금 붙어 있어도 같음', async () => {
  const { readDrawingHeader } = await loadWith('on')
  expect(readDrawingHeader(toContent('%PDF-1.7\n'))).toEqual({ format: 'pdf', version: null })
  expect(readDrawingHeader(toContent(`${'앞\n'.repeat(100)}%PDF-1.4\n`))).toEqual({ format: 'pdf', version: null })
  expect(readDrawingHeader(toContent(`${' '.repeat(2000)}%PDF-1.4\n`))).toBeNull()
  expect(readDrawingHeader(toContent('도면이 아닌 글'))).toBeNull()
  expect(readDrawingHeader(toContent('AC1032'))).toEqual({ format: 'dwg', version: 'AC1032' })
})
