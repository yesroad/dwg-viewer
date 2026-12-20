import type { DrawingFormat } from '@/types/drawing'

export type DrawingHeader = { format: DrawingFormat; version: string | null }

const DRAWING_EXTENSIONS = ['.dwg', '.dxf']

// DXF의 버전은 앞쪽 HEADER 구역에 있음. 긴 주석이 앞에 붙은 파일까지 넉넉히 잡은 길이
const HEADER_BYTES = 65_536

const DWG_MARK = /^AC\d{4}/
const BINARY_DXF_MARK = 'AutoCAD Binary DXF\r\n\x1a\0'
const TEXT_DXF_MARK = /^\s*(?:999\r?\n.*\r?\n\s*)*0\r?\n\s*SECTION\r?\n/
const TEXT_DXF_VERSION = /\$ACADVER\r?\n\s*1\r?\n\s*(AC\d{4})/
const BINARY_DXF_VERSION = /\$ACADVER\0.{1,2}(AC\d{4})/s

// 확장자만 넣는 것은, 비워 두거나 image/vnd.dwg를 더하면 안드로이드 크롬이 카메라 권한부터 묻기 때문
export const DRAWING_FILE_ACCEPT = DRAWING_EXTENSIONS.join()

export function isDrawingFile(fileName: string): boolean {
  const lowerCaseName = fileName.toLowerCase()
  return DRAWING_EXTENSIONS.some((extension) => lowerCaseName.endsWith(extension))
}

export function readDrawingHeader(content: ArrayBuffer): DrawingHeader | null {
  const bytes = new Uint8Array(content, 0, Math.min(content.byteLength, HEADER_BYTES))
  const text = new TextDecoder('latin1').decode(bytes).replace(/^\u00ef\u00bb\u00bf/, '')

  const dwgVersion = DWG_MARK.exec(text)?.[0]
  if (dwgVersion) return { format: 'dwg', version: dwgVersion }
  if (text.startsWith(BINARY_DXF_MARK)) return { format: 'dxf', version: BINARY_DXF_VERSION.exec(text)?.[1] ?? null }
  if (TEXT_DXF_MARK.test(text)) return { format: 'dxf', version: TEXT_DXF_VERSION.exec(text)?.[1] ?? null }
  return null
}
