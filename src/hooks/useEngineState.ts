import { useSyncExternalStore } from 'react'
import type { EngineStore } from '@/engine/store'

export function useEngineState<T>(store: EngineStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
