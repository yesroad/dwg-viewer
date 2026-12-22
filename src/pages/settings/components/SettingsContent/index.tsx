import { useGetDrawingList } from '@/queries/drawing/queries'
import { useGetFolderList } from '@/queries/folder/queries'
import { useGetSettings } from '@/queries/setting/queries'
import { useGetFreeSpace } from '@/queries/storageSpace/queries'
import { AppSection } from '../AppSection'
import { ShortcutSection } from '../ShortcutSection'
import { StorageSection } from '../StorageSection'
import { UnitSection } from '../UnitSection'

export function SettingsContent() {
  const { data: drawings } = useGetDrawingList()
  const { data: folders } = useGetFolderList()
  const { data: settings } = useGetSettings()
  const { data: freeSpace } = useGetFreeSpace()

  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="lg:grid lg:max-w-4xl lg:grid-cols-2 lg:items-start lg:gap-x-4 lg:pt-2">
        <div>
          <StorageSection
            drawings={drawings}
            folders={folders}
            freeSpace={freeSpace}
            lastBackupAt={settings.lastBackupAt}
          />
          <UnitSection unit={settings.lengthUnit} />
        </div>
        <div>
          <ShortcutSection />
          <AppSection />
        </div>
      </div>
    </div>
  )
}
