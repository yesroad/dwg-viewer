import { DRAWING_EXTENSIONS } from '@/utils/drawingFile'

// 바로 해제하지 않는 것은 사파리가 내려받기를 시작한 뒤에도 주소를 읽기 때문
const REVOKE_DELAY_MS = 60_000

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}

// 터치 기기에서 걸지 않는 것은 휴대폰이 DWG를 모르는 형식으로 보고 고르지 못하게 막을 수 있기 때문
export function getDrawingFileAccept(): string | undefined {
  return matchMedia('(pointer: coarse)').matches ? undefined : DRAWING_EXTENSIONS.join()
}
