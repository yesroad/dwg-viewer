const TIME_LIMIT_MS = 1000

const registry = new FinalizationRegistry((notify: () => void) => notify())

// 사파리는 버린 객체를 바로 치우지 않고, 새로 만든 양이 한참 쌓여야 메모리 전체를 훑어 치움. WebAssembly 메모리는 놓을 자리가 몇 개뿐이라 하나 만들 때마다 빈자리를 찾느라 전체를 훑음. 빈 것을 하나 만들었다 버리고, 그것까지 치워지기를 기다리는 방식
export function collectGarbage(): Promise<void> {
  return new Promise((resolve) => {
    registry.register(new WebAssembly.Memory({ initial: 0 }), resolve)
    setTimeout(resolve, TIME_LIMIT_MS)
  })
}
