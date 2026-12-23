import { useGetDrawingList } from '@/queries/drawing/queries'
import { useGetFolderList } from '@/queries/folder/queries'
import { useGetSettings } from '@/queries/setting/queries'
import { useGetFreeSpace } from '@/queries/storageSpace/queries'

export function useSettingsContent() {
  const { data: drawings } = useGetDrawingList()
  const { data: folders } = useGetFolderList()
  const { data: settings } = useGetSettings()
  const { data: freeSpace } = useGetFreeSpace()

  return { drawings, folders, settings, freeSpace }
}
