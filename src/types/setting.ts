import type { SpaceBackgrounds } from './engine'
import type { LengthUnit } from './measure'

export type LibraryTab = 'folder' | 'recent'

export type Settings = {
  libraryTab: LibraryTab
  // 도면을 열 때마다 측정이 시작하는 단위
  lengthUnit: LengthUnit
  backgrounds: SpaceBackgrounds
}

export type SettingChange = { [Name in keyof Settings]: { name: Name; value: Settings[Name] } }[keyof Settings]
