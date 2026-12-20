import type { OpenErrorReason } from '@/types/engine'

export class OpenError extends Error {
  readonly reason: OpenErrorReason

  constructor(reason: OpenErrorReason, options?: ErrorOptions) {
    super(`도면 열기 오류: ${reason}`, options)
    this.name = 'OpenError'
    this.reason = reason
  }
}
