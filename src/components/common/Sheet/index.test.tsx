import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { setScreenWidth } from '@/test/screenWidth'
import { Sheet } from '.'

function MeasureSheet({ wideAs }: { wideAs?: 'menu' | 'window' | 'drawer' }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Sheet
      title="측정"
      trigger={<button type="button">열기</button>}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      wideAs={wideAs}
    >
      <button type="button">거리</button>
    </Sheet>
  )
}

afterEach(() => vi.unstubAllGlobals())

it.each([
  { width: 390, wideAs: 'menu', slot: 'drawer-popup', direction: 'down' },
  { width: 390, wideAs: 'window', slot: 'drawer-popup', direction: 'down' },
  { width: 390, wideAs: 'drawer', slot: 'drawer-popup', direction: 'down' },
  { width: 1280, wideAs: 'menu', slot: 'popover-content', direction: null },
  { width: 1280, wideAs: 'window', slot: 'popover-content', direction: null },
  { width: 1100, wideAs: 'drawer', slot: 'drawer-popup', direction: 'right' },
] as const)('폭 $width px, PC 모습 $wideAs → $slot $direction', async ({ width, wideAs, slot, direction }) => {
  setScreenWidth(width)
  render(<MeasureSheet wideAs={wideAs} />)
  fireEvent.click(screen.getByRole('button', { name: '열기' }))

  const popup = await screen.findByRole('dialog', { name: '측정' })
  expect(popup).toHaveAttribute('data-slot', slot)
  expect(popup.getAttribute('data-swipe-direction')).toBe(direction)
})
