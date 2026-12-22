// 도면에 적힌 경로는 윈도우의 것이라 역슬래시도 나눔
export function getBaseName(path: string): string {
  return path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1)
}

export function replaceExtension(name: string, extension: string): string {
  return `${name.replace(/\.[^.]+$/, '')}.${extension}`
}

// 장 번호를 붙인 이름. 번호의 자릿수를 마지막 장에 맞춰, 이름순으로 늘어놓아도 장 순서가 됨
export function getSheetFileName(name: string, number: number, lastNumber: number, extension: string): string {
  const digits = String(lastNumber).length
  return `${name.replace(/\.[^.]+$/, '')}-${String(number).padStart(digits, '0')}.${extension}`
}
