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
