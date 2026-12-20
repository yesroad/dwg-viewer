import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Sheet } from '@/components/common/Sheet'
import { setScreenWidth } from '@/test/screenWidth'
import { TermTip } from '.'

afterEach(() => vi.unstubAllGlobals())

it('시트 위에 뜨고, Esc는 설명만 닫고 포커스를 ⓘ로 돌려준다', async () => {
  setScreenWidth(390)
  const onOpenChange = vi.fn<(isOpen: boolean) => void>()
  render(
    <Sheet title="측정" isOpen onOpenChange={onOpenChange}>
      <TermTip termId="osnap" />
    </Sheet>,
  )
  const tipButton = screen.getByRole('button', { name: '객체 스냅 설명' })
  tipButton.focus()
  fireEvent.click(tipButton)
  const tip = await screen.findByRole('dialog', { name: '객체 스냅' })
  await waitFor(() => expect(tip.contains(document.activeElement)).toBe(true))

  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  await waitFor(() => expect(tip).not.toBeInTheDocument())
  await waitFor(() => expect(tipButton).toHaveFocus())
  expect(onOpenChange).not.toHaveBeenCalled()
  expect(screen.getByRole('dialog', { name: '측정' })).toBeInTheDocument()
})
