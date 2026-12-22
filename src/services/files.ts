import type { DrawingInput } from '@/services/storage/drawing'
import type { DrawingDetail } from '@/types/drawing'
import { hashContent } from '@/utils/contentHash'
import { getNamedFormat, readDrawingHeader } from '@/utils/drawingFile'

// 바로 해제하지 않는 것은 사파리가 내려받기를 시작한 뒤에도 주소를 읽기 때문
const REVOKE_DELAY_MS = 60_000

// 아이폰의 홈 화면 앱은 내려받는 파일을 저장하지 않고 미리 보기로만 여는 문제. standalone은 아이폰과 아이패드에만 있는 값
export function canDownloadFile(): boolean {
  return !('standalone' in navigator && navigator.standalone)
}

// 아이폰과 아이패드의 사파리는 종류가 PDF면 내려받지 않고 앱이 있던 화면에 그 PDF를 띄우기 때문. 저장되는 이름은 확장자까지 그대로
function hidePdfType(file: File): Blob {
  const isOpenedInPlace = 'standalone' in navigator && file.type === 'application/pdf'
  return isOpenedInPlace ? new Blob([file], { type: 'application/octet-stream' }) : file
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(hidePdfType(file))
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}

// 종류를 비워 두면 안드로이드 크롬이 저장하는 이름 끝에 .txt를 붙이기 때문. PDF는 종류까지 맞아야 크롬에서 공유됨
export function getOriginalFile({ name, format, file }: DrawingDetail): File {
  return new File([file], name, { type: format === 'pdf' ? 'application/pdf' : 'application/octet-stream' })
}

export async function readDrawingFile(file: File): Promise<Omit<DrawingInput, 'folderId'>> {
  const content = await file.arrayBuffer()
  const header = readDrawingHeader(content)
  return {
    hash: await hashContent(content),
    // 맥과 아이폰의 파일 이름은 자모가 풀려 있어, 그대로 두면 다른 기기에서 글자가 벌어져 보이고 검색되지 않음
    name: file.name.normalize('NFC'),
    size: file.size,
    format: header?.format ?? getNamedFormat(file.name) ?? 'dwg',
    version: header?.version ?? null,
    // 고른 파일을 그대로 저장하지 않는 것은 원본이 옮겨지거나 지워지면 함께 읽지 못하게 되기 때문
    file: new Blob([content]),
    openFailure: header ? null : 'unsupported',
  }
}
