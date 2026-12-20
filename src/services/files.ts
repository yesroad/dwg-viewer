import type { DrawingInput } from '@/services/storage/drawing'
import { hashContent } from '@/utils/contentHash'
import { readDrawingHeader } from '@/utils/drawingFile'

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

export async function readDrawingFile(file: File): Promise<Omit<DrawingInput, 'folderId'>> {
  const content = await file.arrayBuffer()
  const header = readDrawingHeader(content)
  return {
    hash: await hashContent(content),
    // 맥과 아이폰의 파일 이름은 자모가 풀려 있어, 그대로 두면 다른 기기에서 글자가 벌어져 보이고 검색되지 않음
    name: file.name.normalize('NFC'),
    size: file.size,
    format: header?.format ?? (file.name.toLowerCase().endsWith('.dxf') ? 'dxf' : 'dwg'),
    version: header?.version ?? null,
    // 고른 파일을 그대로 저장하지 않는 것은 원본이 옮겨지거나 지워지면 함께 읽지 못하게 되기 때문
    file: new Blob([content]),
    openFailure: header ? null : 'unsupported',
  }
}
