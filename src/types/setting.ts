export type LibraryTab = 'folder' | 'recent'

export type Settings = {
  libraryTab: LibraryTab
}

export type SettingChange = { [Name in keyof Settings]: { name: Name; value: Settings[Name] } }[keyof Settings]
