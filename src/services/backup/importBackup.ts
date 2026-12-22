import { backupService } from '@/services/storage/backup'
import { getFreeSpace } from '@/services/storageSpace'
import type { Backup, ImportPreview, ImportResult } from '@/types/backup'
import { BACKUP_JSON, getContentPath, getThumbnailPath, planImport, readBackupText } from '@/utils/backupFormat'
import { hashContent } from '@/utils/contentHash'
import { mapInOrder } from '@/utils/inOrder'
import { BackupError } from './backupError'
import { readZipEntries } from './zipEntries'

export type OpenedBackup = { name: string; backup: Backup; entries: Map<string, Blob>; preview: ImportPreview }

// 백업에 적힌 해시를 믿지 않고 내용으로 다시 셈. 하나라도 다르면 넣기 전에 백업 전체를 거부
async function assertContents({ files }: Backup, entries: Map<string, Blob>) {
  await mapInOrder(files, async ({ hash, size }) => {
    const content = entries.get(getContentPath(hash))
    if (content?.size !== size || (await hashContent(await content.arrayBuffer())) !== hash) {
      throw new BackupError('invalid')
    }
  })
}

export async function openBackup(file: File): Promise<OpenedBackup> {
  const entries = await readZipEntries(file)
  const json = entries?.get(BACKUP_JSON)
  if (!entries || !json) throw new BackupError('invalid')
  const backup = readBackupText(await json.text())
  if (typeof backup === 'string') throw new BackupError(backup)
  await assertContents(backup, entries)

  const plan = planImport(backup, await backupService.getDevice())
  const preview = {
    folderCount: backup.folders.length,
    drawingCount: backup.files.length,
    newFolderCount: plan.folders.length,
    newDrawingCount: plan.drawings.length,
    addedMarkCount: plan.addedMarks.length,
    replacedMarkCount: plan.replacedMarks.length,
    neededBytes: plan.drawings.reduce(
      (sum, { hash, size }) => sum + size + (entries.get(getThumbnailPath(hash))?.size ?? 0),
      0,
    ),
    freeBytes: await getFreeSpace(),
  }
  return { name: file.name, backup, entries, preview }
}

// 도면마다 따로 저장해 모두 메모리에 올리지 않음. 도중에 멈춰도 같은 백업을 다시 가져오면 남은 것만 이어서 들어감
export async function importBackup(
  { backup, entries }: Pick<OpenedBackup, 'backup' | 'entries'>,
  keepsDeviceMarks: boolean,
): Promise<ImportResult> {
  const { addedFolderCount, ids } = await backupService.addFolders(backup)
  const added = await mapInOrder(backup.files, async (drawing) => {
    const { hash, folderId } = drawing
    if (await backupService.hasDrawing(hash)) return false
    const content = await entries.get(getContentPath(hash))?.arrayBuffer()
    if (!content) throw new BackupError('invalid')
    const thumbnail = (await entries.get(getThumbnailPath(hash))?.arrayBuffer()) ?? null
    const placed = { ...drawing, folderId: folderId === null ? null : (ids.get(folderId) ?? null) }
    return backupService.addDrawing({ ...placed, thumbnail }, content)
  })
  await backupService.mergeAnnotations(backup.annotations, keepsDeviceMarks)

  const addedDrawingCount = added.filter(Boolean).length
  return { addedFolderCount, addedDrawingCount, keptDrawingCount: added.length - addedDrawingCount }
}
