const DRAWING_EXTENSIONS = ['.dwg', '.dxf']

// 확장자만 넣는 것은, 비워 두거나 image/vnd.dwg를 더하면 안드로이드 크롬이 카메라 권한부터 묻기 때문
export const DRAWING_FILE_ACCEPT = DRAWING_EXTENSIONS.join()

export function isDrawingFile(fileName: string): boolean {
  const lowerCaseName = fileName.toLowerCase()
  return DRAWING_EXTENSIONS.some((extension) => lowerCaseName.endsWith(extension))
}
