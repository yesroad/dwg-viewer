import { ANDROID_APP_ID } from '@/constants/app'

type InstallPromptEvent = Event & { prompt: () => Promise<unknown> }

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallPromptEvent
  }
}

const ANDROID_APP_KEY = 'isAndroidApp'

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

// 홈 화면에 추가한 앱과 안드로이드 앱 모두
export function isInstalledApp(): boolean {
  return matchMedia('(display-mode: standalone)').matches
}

// 안드로이드 앱이 연 화면은 referrer에 패키지 이름이 있음. 새로고침하면 지워져서 처음 열릴 때 옮겨 적는 값
export function keepAndroidApp(): void {
  if (document.referrer.startsWith(`android-app://${ANDROID_APP_ID}`)) sessionStorage.setItem(ANDROID_APP_KEY, 'true')
}

export function isAndroidApp(): boolean {
  return sessionStorage.getItem(ANDROID_APP_KEY) !== null
}
