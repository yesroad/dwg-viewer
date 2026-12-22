import { afterEach, expect, test, vi } from 'vitest'
import { canShareFile, getShareLimit, shareFiles } from './share'

const acceptAll = { canShare: () => true }
const rejectWith = (name: string) => ({ share: () => Promise.reject(new DOMException('거절', name)) })

afterEach(() => vi.unstubAllGlobals())

test('공유 창이 없는 브라우저에서는 어떤 파일도 공유하지 않음', () => {
  vi.stubGlobal('navigator', {})
  expect(canShareFile('평면도.png')).toBe(false)
})

test('크롬 계열에서는 된다고 답해도 이미지와 PDF만 공유함', () => {
  vi.stubGlobal('navigator', { ...acceptAll, userAgentData: {} })
  expect(['평면도.png', '평면도.PDF', '평면도.dwg', '평면도.dxf'].map(canShareFile)).toEqual([true, true, false, false])
})

test('그 밖의 브라우저에서는 브라우저의 답을 따름', () => {
  vi.stubGlobal('navigator', acceptAll)
  expect(canShareFile('평면도.dwg')).toBe(true)

  vi.stubGlobal('navigator', { canShare: () => false })
  expect(canShareFile('평면도.png')).toBe(false)
})

test('한 번에 공유하는 파일 수는 크롬 계열에서만 10개까지임', () => {
  vi.stubGlobal('navigator', { ...acceptAll, userAgentData: {} })
  expect(getShareLimit()).toBe(10)

  vi.stubGlobal('navigator', acceptAll)
  expect(getShareLimit()).toBe(Infinity)
})

test('공유 창을 그냥 닫으면 넘어가고, 막히면 실패로 알림', async () => {
  const file = new File([], '평면도.png')
  vi.stubGlobal('navigator', rejectWith('AbortError'))
  await expect(shareFiles([file])).resolves.toBe(false)

  vi.stubGlobal('navigator', rejectWith('NotAllowedError'))
  await expect(shareFiles([file])).rejects.toThrow('거절')
})
