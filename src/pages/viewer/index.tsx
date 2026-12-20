import { useParams } from 'react-router'
import { StorageBoundary } from '@/components/common/StorageBoundary'
import { SavedDrawing } from './components/SavedDrawing'
import { ViewerMessage } from './components/ViewerMessage'

export function ViewerPage() {
  const { hash } = useParams()

  return (
    <section aria-label="뷰어" className="flex min-h-0 flex-1">
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {hash ? (
          <StorageBoundary key={hash}>
            <SavedDrawing hash={hash} />
          </StorageBoundary>
        ) : (
          <ViewerMessage title="열린 도면이 없어요" description="왼쪽 목록에서 도면을 고르세요." />
        )}
      </div>
      <aside aria-label="도면 패널" className="w-72 shrink-0 border-l max-xl:hidden" />
    </section>
  )
}
