import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Tabs } from '.'

const TABS = [
  { id: 'folder', label: '폴더' },
  { id: 'recent', label: '최근' },
] as const

function LibraryTabs() {
  const [tab, setTab] = useState<'folder' | 'recent'>('folder')

  return <Tabs label="목록 보기" tabs={TABS} value={tab} panelId="list" onChange={setTab} />
}

it('화살표로 탭을 오가고 끝에서는 처음으로 돌아온다', () => {
  render(<LibraryTabs />)
  const folder = screen.getByRole('tab', { name: '폴더' })
  const recent = screen.getByRole('tab', { name: '최근' })

  folder.focus()
  fireEvent.keyDown(folder, { key: 'ArrowRight' })
  expect(recent).toHaveFocus()
  expect(recent).toHaveAttribute('aria-selected', 'true')

  fireEvent.keyDown(recent, { key: 'ArrowRight' })
  expect(folder).toHaveFocus()
  expect(recent).toHaveAttribute('tabindex', '-1')
})
