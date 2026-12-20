import { CaretLeftIcon } from '@phosphor-icons/react'
import { HelpButton } from '@/components/common/HelpButton'
import { StorageBoundary } from '@/components/common/StorageBoundary'
import { Button } from '@/components/ui/button'
import { useGoBack } from '@/hooks/useGoBack'
import { SettingsContent } from './components/SettingsContent'

export function SettingsPage() {
  const goBack = useGoBack()

  return (
    <section aria-label="설정" className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-bar shrink-0 items-center gap-1 px-2 lg:border-b lg:px-3">
        <Button variant="ghost" size="icon" aria-label="뒤로" onClick={goBack}>
          <CaretLeftIcon />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold lg:px-1 dense:font-semibold">설정</h1>
        <HelpButton topicId="keep" />
      </header>
      <StorageBoundary>
        <SettingsContent />
      </StorageBoundary>
    </section>
  )
}
