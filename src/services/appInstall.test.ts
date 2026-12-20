import { afterEach, expect, test, vi } from 'vitest'
import { isAddedByShareMenu, keepInstallPrompt, openInstallPrompt } from './appInstall'

afterEach(() => vi.unstubAllGlobals())

test('브라우저가 준 설치 창을 누를 때까지 보관했다가 한 번만 엶', () => {
  keepInstallPrompt()
  expect(openInstallPrompt()).toBe(false)

  const prompt = vi.fn<() => Promise<void>>().mockResolvedValue()
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt })
  window.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  expect(prompt).not.toHaveBeenCalled()

  expect([openInstallPrompt(), openInstallPrompt()]).toEqual([true, false])
  expect(prompt).toHaveBeenCalledTimes(1)
})

test.each([
  { device: '아이폰', navigator: { standalone: false, maxTouchPoints: 5 }, isShareMenu: true },
  { device: '맥의 사파리', navigator: { standalone: false, maxTouchPoints: 0 }, isShareMenu: false },
  { device: '안드로이드', navigator: { maxTouchPoints: 5 }, isShareMenu: false },
])('공유 메뉴로 추가하는 기기인지 - $device $isShareMenu', ({ navigator, isShareMenu }) => {
  vi.stubGlobal('navigator', navigator)
  expect(isAddedByShareMenu()).toBe(isShareMenu)
})
