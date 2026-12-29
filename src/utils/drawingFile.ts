import { OPENABLE_FORMATS } from '@/constants/fileFormat'
import type { DrawingFormat } from '@/types/drawing'

export type DrawingHeader = { format: DrawingFormat; version: string | null }

// DXF의 버전은 앞쪽 HEADER 구역에 있음. 긴 주석이 앞에 붙은 파일까지 넉넉히 잡은 길이
export const HEADER_BYTES = 65_536

const DWG_MARK = /^AC\d{4}/
const BINARY_DXF_MARK = 'AutoCAD Binary DXF\r\n\x1a\0'
const TEXT_DXF_MARK = /^\s*(?:999\r?\n.*\r?\n\s*)*0\r?\n\s*SECTION\r?\n/
const TEXT_DXF_VERSION = /\$ACADVER\r?\n\s*1\r?\n\s*(AC\d{4})/
const BINARY_DXF_VERSION = /\$ACADVER\0.{1,2}(AC\d{4})/s
// 앞에 다른 글자가 붙은 PDF도 여는 프로그램이 많아, 흔히 쓰는 길이까지 찾음
const PDF_MARK = /^[^]{0,1019}%PDF-/

// 확장자만 넣는 것은, 비워 두거나 image/vnd.dwg를 더하면 안드로이드 크롬이 카메라 권한부터 묻기 때문
export const DRAWING_FILE_ACCEPT = OPENABLE_FORMATS.map((format) => `.${format}`).join()

// 손가락으로 쓰는 기기에서 쓰는 값. 모르는 형식까지 받아야 아이폰이 사진 메뉴 없이 파일 창을 바로 띄우고, PDF가 섞여도 DWG와 DXF를 흐리게 막지 않음
export const TOUCH_FILE_ACCEPT = `${DRAWING_FILE_ACCEPT},application/octet-stream`

// 확장자로 본 형식. 여는 형식이 아니면 undefined
export function getNamedFormat(fileName: string): DrawingFormat | undefined {
  const lowerCaseName = fileName.toLowerCase()
  return OPENABLE_FORMATS.find((format) => lowerCaseName.endsWith(`.${format}`))
}

export function isDrawingFile(fileName: string): boolean {
  return getNamedFormat(fileName) !== undefined
}

export function readDrawingHeader(content: ArrayBuffer): DrawingHeader | null {
  const bytes = new Uint8Array(content, 0, Math.min(content.byteLength, HEADER_BYTES))
  const text = new TextDecoder('latin1').decode(bytes).replace(/^\u00ef\u00bb\u00bf/, '')

  const dwgVersion = DWG_MARK.exec(text)?.[0]
  if (dwgVersion) return { format: 'dwg', version: dwgVersion }
  if (text.startsWith(BINARY_DXF_MARK)) return { format: 'dxf', version: BINARY_DXF_VERSION.exec(text)?.[1] ?? null }
  if (TEXT_DXF_MARK.test(text)) return { format: 'dxf', version: TEXT_DXF_VERSION.exec(text)?.[1] ?? null }
  if (OPENABLE_FORMATS.includes('pdf') && PDF_MARK.test(text)) return { format: 'pdf', version: null }
  return null
}
