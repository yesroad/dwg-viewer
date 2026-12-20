import type { Page } from '@playwright/test'

type TouchPoint = { x: number; y: number }

// 손가락을 대고, 옮기고, 떼는 함수를 만듦. 자리는 손가락마다 하나씩
export async function createTouch(page: Page) {
  const client = await page.context().newCDPSession(page)
  return (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: TouchPoint[]) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints })
}
