import type { ImportPreview } from '@/types/backup'
import { formatCounts } from './folderTree'
import { formatFileSize } from './format'

// 가져오기 전에 보여 주는 문구. 넣을 것이 없거나 공간이 모자라면 가져오기를 막음
export function describePreview(
  preview: ImportPreview,
  keepsDeviceMarks: boolean,
): { lines: string[]; isBlocked: boolean } {
  const { folderCount, drawingCount, newFolderCount, newDrawingCount, neededBytes, freeBytes } = preview
  const contents = formatCounts({ folderCount, drawingCount })
  const added = formatCounts({ folderCount: newFolderCount, drawingCount: newDrawingCount })
  const existingCount = drawingCount - newDrawingCount
  const changedMarkCount = preview.addedMarkCount + (keepsDeviceMarks ? 0 : preview.replacedMarkCount)
  const isFull = freeBytes !== null && neededBytes > freeBytes
  const hasNothing = added === '' && changedMarkCount === 0

  const lines = [
    contents ? `${contents}가 들어 있어요.` : '들어 있는 도면이 없어요.',
    added && `새로 추가: ${added}`,
    existingCount > 0 && `이미 있는 도면: ${existingCount}개(그대로 둬요)`,
    changedMarkCount > 0 && `마크업과 측정이 바뀌는 도면: ${changedMarkCount}개`,
    newDrawingCount > 0 &&
      `필요한 공간: ${formatFileSize(neededBytes)}${freeBytes === null ? '' : `, 남은 공간: 약 ${formatFileSize(freeBytes)}`}`,
    isFull && '공간이 부족해요. 안 쓰는 도면을 삭제하고 다시 시도해 주세요.',
    hasNothing && '새로 넣을 것이 없어요.',
  ]
  return { lines: lines.flatMap((line) => line || []), isBlocked: isFull || hasNothing }
}
