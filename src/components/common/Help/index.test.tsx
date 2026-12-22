import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { HelpButton } from '@/components/common/HelpButton'
import { setScreenWidth } from '@/test/screenWidth'

beforeEach(() => {
  setScreenWidth(390)
  // jsdom에는 화면 배치가 없어 요소의 스크롤도 없음
  Element.prototype.scrollTo = () => {}
})
afterEach(() => vi.unstubAllGlobals())

const open = async () => {
  fireEvent.click(screen.getByRole('button', { name: '도움말' }))
  return screen.findByRole('dialog')
}

it('화면의 주제로 열리고, 전체 도움말에서 다른 주제로 넘어간다', async () => {
  render(<HelpButton topicId="view" />)
  const dialog = await open()
  expect(dialog).toHaveAccessibleName('도면 보기')

  fireEvent.click(within(dialog).getByRole('button', { name: '전체 도움말' }))
  expect(dialog).toHaveAccessibleName('도움말')
  expect(within(dialog).queryByRole('button', { name: '전체 도움말' })).not.toBeInTheDocument()

  fireEvent.click(within(dialog).getByRole('button', { name: /^측정/ }))
  expect(dialog).toHaveAccessibleName('측정과 마크업')
  expect(within(dialog).getByRole('region', { name: '측정과 마크업' })).toHaveFocus()
})

it('PDF 열어 보기를 끈 빌드에서는 PDF 주제가 목록에 없다', async () => {
  render(<HelpButton topicId="view" />)
  const dialog = await open()
  fireEvent.click(within(dialog).getByRole('button', { name: '전체 도움말' }))
  expect(within(dialog).queryByRole('button', { name: /PDF 보기/ })).not.toBeInTheDocument()
  expect(within(dialog).getAllByRole('listitem')).toHaveLength(6)
})

it('닫았다가 다시 열면 그 화면의 주제로 돌아온다', async () => {
  render(<HelpButton topicId="view" />)
  const dialog = await open()
  fireEvent.click(within(dialog).getByRole('button', { name: '전체 도움말' }))
  fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

  expect(await open()).toHaveAccessibleName('도면 보기')
})
