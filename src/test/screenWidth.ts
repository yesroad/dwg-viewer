import { vi } from 'vitest'

// jsdom에 없는 matchMedia 대신 쓰는 것. `(min-width: …px)`만 판정
export function setScreenWidth(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: width >= Number(/min-width: (\d+)px/.exec(query)?.[1]),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}
