import { registerSW } from 'virtual:pwa-register'

// 새 버전을 다 받으면 알려 주기만 하고, 교체는 applyUpdate를 부를 때만 진행
export function startOfflineCache(onNewVersion: (applyUpdate: () => void) => void): void {
  const updateApp = registerSW({
    onNeedRefresh: () => onNewVersion(() => void updateApp()),
    onRegisterError: console.error,
  })
}
