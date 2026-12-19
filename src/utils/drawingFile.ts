export const DRAWING_EXTENSIONS = ['.dwg', '.dxf']

export function isDrawingFile(fileName: string): boolean {
  const lowerCaseName = fileName.toLowerCase()
  return DRAWING_EXTENSIONS.some((extension) => lowerCaseName.endsWith(extension))
}
