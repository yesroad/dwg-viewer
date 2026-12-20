const KB = 1024
const MB = KB * 1024
const GB = MB * 1024

export function formatFileSize(bytes: number): string {
  if (bytes >= GB) return `${(bytes / GB).toFixed(1)} GB`
  if (bytes >= MB) return `${(bytes / MB).toFixed(1)} MB`
  return `${Math.ceil(bytes / KB)} KB`
}

// 저장한 시각은 UTC라 글자만 잘라 쓰면 우리나라에서 오전 9시 전에는 어제 날짜가 되는 것 방지
export function formatDate(time: string): string {
  const date = new Date(time)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}
