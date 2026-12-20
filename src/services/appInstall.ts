type InstallPromptEvent = Event & { prompt: () => Promise<unknown> }

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallPromptEvent
  }
}

// 브라우저의 설치 창은 이 이벤트로만 열 수 있어 누를 때까지 보관
let installPrompt: InstallPromptEvent | null = null

export function keepInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    // 브라우저가 설치 안내를 먼저 띄우지 않게 하는 처리
    event.preventDefault()
    installPrompt = event
  })
}

// 설치 창을 열었으면 true. 이미 설치했거나 설치 창이 없는 브라우저면 false
export function openInstallPrompt(): boolean {
  if (!installPrompt) return false

  void installPrompt.prompt()
  installPrompt = null
  return true
}

export function isInstalledApp(): boolean {
  return !matchMedia('(display-mode: browser)').matches
}

// 아이폰과 아이패드는 사파리의 공유 메뉴로만 추가. standalone은 맥의 사파리에도 있을 수 있어 손가락으로 쓰는 기기인지 함께 확인
export function isAddedByShareMenu(): boolean {
  return 'standalone' in navigator && navigator.maxTouchPoints > 0
}
