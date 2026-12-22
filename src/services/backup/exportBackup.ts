import { Zip, ZipPassThrough } from 'fflate'
import { BACKUP_MAX_BYTES } from '@/constants/limits'
import { backupService } from '@/services/storage/backup'
import { BACKUP_JSON, getContentPath, getThumbnailPath } from '@/utils/backupFormat'
import { formatDate } from '@/utils/format'
import { mapInOrder } from '@/utils/inOrder'
import { BackupError } from './backupError'

// 도면을 하나씩 읽어 담음. 담은 조각은 바로 Blob으로 바꿔 브라우저가 메모리 밖에 둘 수 있게 함
export async function exportBackup(): Promise<File> {
  const backup = await backupService.getBackup()
  if (backup.files.reduce((sum, { size }) => sum + size, 0) > BACKUP_MAX_BYTES) throw new BackupError('tooLarge')

  const parts: Blob[] = []
  const zip = new Zip((error, chunk) => {
    if (error) throw error
    parts.push(new Blob([chunk.slice()]))
  })
  const add = (path: string, bytes: Uint8Array) => {
    const entry = new ZipPassThrough(path)
    zip.add(entry)
    entry.push(bytes, true)
  }

  add(BACKUP_JSON, new TextEncoder().encode(JSON.stringify(backup)))
  await mapInOrder(backup.files, async ({ hash }) => {
    const { content, thumbnail } = await backupService.getContent(hash)
    add(getContentPath(hash), new Uint8Array(content))
    if (thumbnail) add(getThumbnailPath(hash), new Uint8Array(thumbnail))
  })
  zip.end()

  const file = new File(parts, `백업-${formatDate(backup.exportedAt)}.zip`, { type: 'application/zip' })
  if (file.size > BACKUP_MAX_BYTES) throw new BackupError('tooLarge')
  return file
}
