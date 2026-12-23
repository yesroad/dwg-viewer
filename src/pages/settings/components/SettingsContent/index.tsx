import { AppSection } from '../AppSection'
import { ShortcutSection } from '../ShortcutSection'
import { StorageSection } from '../StorageSection'
import { UnitSection } from '../UnitSection'
import { useSettingsContent } from './useSettingsContent'

export function SettingsContent() {
  const { drawings, folders, settings, freeSpace } = useSettingsContent()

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
