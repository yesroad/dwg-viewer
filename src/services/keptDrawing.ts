type KeptDrawing = {
  hash: string
  // 중단하면 엔진이 도면을 닫음
  controller: AbortController
}

// 뷰어를 떠나도 닫지 않고 남겨 둔 도면. 목록과 설정도 닫을 수 있게, 엔진을 불러오지 않는 자리에 둠
let kept: KeptDrawing | null = null

export function isKept(hash: string): boolean {
  return kept?.hash === hash
}

export function keepDrawing(drawing: KeptDrawing): void {
  kept = drawing
}

export function closeKeptDrawing(): void {
  kept?.controller.abort()
  kept = null
}

// 같은 도면이면 넘겨받음. 엔진은 도면을 하나만 열 수 있어 다른 도면이면 닫음
export function takeKeptDrawing(hash: string): AbortController | null {
  if (kept?.hash !== hash) {
    closeKeptDrawing()
    return null
  }
  const { controller } = kept
  kept = null
  return controller
}
