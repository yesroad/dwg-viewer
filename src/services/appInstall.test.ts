import { expect, test, vi } from 'vitest'
import { keepInstallPrompt, openInstallPrompt } from './appInstall'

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
