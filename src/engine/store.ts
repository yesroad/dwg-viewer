export type EngineStore<T> = {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => T
}

export function createStore<T>(initial: T): EngineStore<T> & { set: (value: T) => void } {
  const listeners = new Set<() => void>()
  let current = initial
  return {
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot: () => current,
    set: (value) => {
      current = value
      for (const listener of listeners) listener()
    },
  }
}
