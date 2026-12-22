import type { SpaceBackgrounds } from './engine'
import type { LengthUnit } from './measure'

export type LibraryTab = 'folder' | 'recent'

export type Settings = {
  libraryTab: LibraryTab
  // 도면을 열 때마다 측정이 시작하는 단위
  lengthUnit: LengthUnit
  backgrounds: SpaceBackgrounds
  // 이 기기에서 마지막으로 백업한 시각. 백업 파일에는 넣지 않음
  lastBackupAt: string | null
}

// 저장소와 백업 파일에 든 모양
export type SettingRecord = SettingChange & { createdAt: string; updatedAt: string }

export type SettingChange = { [Name in keyof Settings]: { name: Name; value: Settings[Name] } }[keyof Settings]
