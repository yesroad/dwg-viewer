import { afterEach, expect, test, vi } from 'vitest'
import { downloadFile } from './files'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// 내려받는 링크에 실린 내용의 종류와 파일 이름
function download(file: File) {
  let saved = new Blob()
  let name = ''
  const createObjectURL = (blob: Blob) => {
    saved = blob
    return 'blob:시험'
  }
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: () => {} })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    name = this.download
  })
  downloadFile(file)
  return { type: saved.type, name }
}

const pdf = new File(['%PDF'], '평면도.pdf', { type: 'application/pdf' })
const png = new File([], '평면도.png', { type: 'image/png' })

test('아이폰과 아이패드에서는 PDF만 종류를 가리고 내려받음', () => {
  vi.stubGlobal('navigator', { standalone: false })
  expect(download(pdf)).toEqual({ type: 'application/octet-stream', name: '평면도.pdf' })
  expect(download(png)).toEqual({ type: 'image/png', name: '평면도.png' })
})

test('그 밖의 기기에서는 종류를 그대로 두고 내려받음', () => {
  vi.stubGlobal('navigator', {})
  expect(download(pdf)).toEqual({ type: 'application/pdf', name: '평면도.pdf' })
})
