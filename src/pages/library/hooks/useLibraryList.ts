import { useState } from 'react'
import { useUpdateSetting } from '@/queries/setting/mutations'
import { useGetSettings } from '@/queries/setting/queries'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import type { LibraryTab } from '@/types/setting'
import { getChildFolders, sortFolders } from '@/utils/folderTree'
import { searchByName } from '@/utils/searchName'

export type LibraryView = LibraryTab | 'search'

export function useLibraryList(drawings: Drawing[], folders: Folder[], folderId: string | null) {
  const { data: settings } = useGetSettings()
  const { mutate: updateSetting } = useUpdateSetting()

  const [query, setQuery] = useState('')

  const tab = settings.libraryTab
  const isSearching = query.trim() !== ''
  const view: LibraryView = isSearching ? 'search' : tab
  const rows = {
    search: () => ({ folders: sortFolders(searchByName(folders, query)), drawings: searchByName(drawings, query) }),
    recent: () => ({ folders: [], drawings }),
    folder: () => ({
      folders: getChildFolders(folders, folderId),
      drawings: drawings.filter((drawing) => drawing.folderId === folderId),
    }),
  }[view]()

  const setTab = (value: LibraryTab) => updateSetting({ name: 'libraryTab', value })

  return { view, rows, tab, query, setTab, setQuery }
}
