import { Component, Suspense, type ReactNode } from 'react'
import { StateMessage } from '@/components/common/StateMessage'
import { Button } from '@/components/ui/button'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { StorageError } from '@/services/storageError'

type Props = { children: ReactNode }

type State = { error: unknown }

const UNKNOWN_ERROR_MESSAGE = {
  title: '화면을 보여 주지 못했어요',
  description: '잠시 문제가 생겼어요. 새로고침해 주세요.',
}

export class StorageBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: unknown): State {
    return { error }
  }

  render() {
    const { error } = this.state
    if (error === null) return <Suspense fallback={null}>{this.props.children}</Suspense>

    const message = error instanceof StorageError ? STORAGE_ERROR_MESSAGE[error.reason] : UNKNOWN_ERROR_MESSAGE
    return (
      <StateMessage {...message} className="min-h-0 flex-1 py-6">
        <Button variant="secondary" size="sm" onClick={() => location.reload()}>
          새로고침
        </Button>
      </StateMessage>
    )
  }
}
