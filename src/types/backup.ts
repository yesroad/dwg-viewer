import type { AnnotationRecord } from './annotation'
import type { Drawing } from './drawing'
import type { Folder } from './folder'
import type { SettingRecord } from './setting'

export type BackupDrawing = Omit<Drawing, 'thumbnail'>

// 백업 파일의 backup.json. 원본 파일과 썸네일은 ZIP 안에 따로 둠
export type Backup = {
  version: number
  exportedAt: string
  files: BackupDrawing[]
  folders: Folder[]
  annotations: AnnotationRecord[]
  settings: SettingRecord[]
}

export type BackupProblem = 'invalid' | 'newer'

// 가져오기 전에 견주는 이 기기의 자료
export type DeviceRecords = Pick<Backup, 'folders' | 'annotations'> & { hashes: string[] }

export type ImportPreview = {
  folderCount: number
  drawingCount: number
  newFolderCount: number
  newDrawingCount: number
  // 이미 있는 도면 가운데 기기에 기록이 없어 더하는 것과, 백업 쪽이 최근이라 바꾸는 것
  addedMarkCount: number
  replacedMarkCount: number
  neededBytes: number
  freeBytes: number | null
}

export type ImportResult = { addedDrawingCount: number; addedFolderCount: number; keptDrawingCount: number }
