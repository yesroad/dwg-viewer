// 크롬 계열에만 있는 값
type PerformanceWithMemory = Performance & { memory?: { usedJSHeapSize: number } }

export function readMemory(): number | undefined {
  return (performance as PerformanceWithMemory).memory?.usedJSHeapSize
}
