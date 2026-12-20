import { useParams } from 'react-router'
import { StorageBoundary } from '@/components/common/StorageBoundary'
import { SavedDrawing } from './components/SavedDrawing'
import { ViewerMessage } from './components/ViewerMessage'

export function ViewerPage() {
  const { hash } = useParams()

  return (
    <section aria-label="뷰어" className="relative flex min-h-0 flex-1">
      {hash ? (
        <StorageBoundary key={hash}>
          <SavedDrawing hash={hash} />
        </StorageBoundary>
      ) : (
        <ViewerMessage title="열린 도면이 없어요" description="왼쪽 목록에서 도면을 고르세요." />
      )}
    </section>
  )
}
