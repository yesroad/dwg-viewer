import { expect, test } from 'vitest'
import { HELP_TOPICS } from '@/constants/help'
import { getHelpItems } from './helpItems'

const IOS = '아이폰|아이패드|사파리|파일 앱'
const ANDROID = '안드로이드|크롬|공유 메뉴'
const PHONE = '홈 화면|손가락|길게 누르'
const MOUSE = '휠|끌어|단축키|Esc|Enter|Ctrl|Cmd|앱 설치|설치하면'

const ENVIRONMENTS = [
  { name: '아이폰의 사파리', device: 'ios', isInstalled: false, isTouch: true, others: [ANDROID, MOUSE] },
  {
    name: '아이폰에 추가한 앱',
    device: 'ios',
    isInstalled: true,
    isTouch: true,
    others: [ANDROID, MOUSE, '홈 화면에 추가', '브라우저'],
  },
  { name: '안드로이드의 브라우저', device: 'android', isInstalled: false, isTouch: true, others: [IOS, MOUSE] },
  {
    name: '안드로이드에 설치한 앱',
    device: 'android',
    isInstalled: true,
    isTouch: true,
    others: [IOS, MOUSE, '홈 화면'],
  },
  { name: 'PC의 브라우저', device: 'pc', isInstalled: false, isTouch: false, others: [IOS, ANDROID, PHONE] },
  { name: 'PC에 설치한 앱', device: 'pc', isInstalled: true, isTouch: false, others: [IOS, ANDROID, PHONE, '설치'] },
] as const

test.each(ENVIRONMENTS)('$name에서는 다른 기기의 이름과 방법이 나오지 않는다', ({ others, ...environment }) => {
  const other = new RegExp(others.join('|'))
  for (const { items } of Object.values(HELP_TOPICS)) {
    const shown = getHelpItems(items, environment)
    expect(shown.filter(({ name, text }) => other.test(`${name} ${text}`))).toEqual([])
    // 한 주제에 같은 이름이 둘이면 서로 다른 기기의 설명이 함께 나온 것
    expect(new Set(shown.map(({ name }) => name)).size).toBe(shown.length)
  }
})

test.each([
  { name: '아이폰', device: 'ios', isInstalled: false, received: '파일 앱에 저장한 뒤 파일 열기로 열어요.' },
  {
    name: '안드로이드',
    device: 'android',
    isInstalled: false,
    received: '홈 화면에 추가하면 다른 앱의 공유 메뉴에서 바로 열 수 있어요.',
  },
  {
    name: '안드로이드 앱',
    device: 'android',
    isInstalled: true,
    received: '다른 앱의 공유 메뉴에서 이 앱을 고르면 바로 열려요.',
  },
  { name: 'PC', device: 'pc', isInstalled: false, received: undefined },
] as const)('다른 앱에서 받은 도면을 여는 방법 - $name', ({ device, isInstalled, received }) => {
  const shown = getHelpItems(HELP_TOPICS.start.items, { device, isInstalled, isTouch: device !== 'pc' })
  expect(shown.find(({ name }) => /공유로 받기|받은 도면/.test(name))?.text).toBe(received)
})
