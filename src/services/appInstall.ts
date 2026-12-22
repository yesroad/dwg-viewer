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
