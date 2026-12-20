// 도면에 적힌 경로는 윈도우의 것이라 역슬래시도 나눔
export function getBaseName(path: string): string {
  return path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1)
}

export function replaceExtension(name: string, extension: string): string {
  return `${name.replace(/\.[^.]+$/, '')}.${extension}`
}
