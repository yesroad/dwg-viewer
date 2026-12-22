import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useHotkey } from './useHotkey'

type Props = { code?: string; withCtrl?: boolean; isEnabled?: boolean; overlayRole?: string; isModal?: boolean }

const onPress = vi.fn<() => void>()

function Screen({ code = 'KeyF', withCtrl, isEnabled = true, overlayRole, isModal = true }: Props) {
  useHotkey(code, onPress, { withCtrl, isEnabled })

  return (
    <>
      <button type="button">도면</button>
      <input aria-label="검색" />
      <input type="checkbox" aria-label="레이어" />
      <div aria-label="메모" contentEditable="plaintext-only" />
      <div data-modal={isModal}>
        <div role={overlayRole}>
          <button type="button">겹쳐 뜬 버튼</button>
        </div>
      </div>
    </>
  )
}

function press(target: HTMLElement, event: KeyboardEventInit) {
  onPress.mockClear()
  fireEvent.keyDown(target, event)
  return onPress.mock.calls.length
}

it('한글 입력 상태에서 눌러도 글쇠의 자리로 알아듣는다', () => {
  render(<Screen />)
  expect(press(document.body, { code: 'KeyF', key: 'ㄹ' })).toBe(1)
  expect(press(document.body, { code: 'KeyL', key: 'f' })).toBe(0)
})

it('글을 쓰는 칸에서는 듣지 않고, 체크 상자에서는 듣는다', () => {
  render(<Screen />)
  expect(press(screen.getByRole('button', { name: '도면' }), { code: 'KeyF' })).toBe(1)
  expect(press(screen.getByRole('textbox', { name: '검색' }), { code: 'KeyF' })).toBe(0)
  expect(press(screen.getByRole('checkbox', { name: '레이어' }), { code: 'KeyF' })).toBe(1)
})

it('도면 위에 띄운 입력 칸에서는 듣지 않는다', () => {
  render(<Screen />)
  expect(press(screen.getByLabelText('메모'), { code: 'KeyF' })).toBe(0)
})

it('한글을 조합하는 중에 올라온 글쇠는 듣지 않는다', () => {
  render(<Screen />)
  expect(press(document.body, { code: 'KeyF', isComposing: true })).toBe(0)
})

it.each(['dialog', 'alertdialog', 'menu'])('겹쳐 뜬 %s 안에서는 듣지 않는다', (overlayRole) => {
  const { rerender } = render(<Screen overlayRole={overlayRole} />)
  const button = screen.getByRole('button', { name: '겹쳐 뜬 버튼' })
  expect(press(button, { code: 'KeyF' })).toBe(0)
  rerender(<Screen overlayRole={overlayRole} withCtrl />)
  expect(press(button, { code: 'KeyF', ctrlKey: true })).toBe(0)
})

it('도면을 막지 않는 서랍 안에서는 듣는다', () => {
  render(<Screen overlayRole="dialog" isModal={false} />)
  expect(press(screen.getByRole('button', { name: '겹쳐 뜬 버튼' }), { code: 'KeyF' })).toBe(1)
})

it.each([
  { name: 'Ctrl', modifier: { ctrlKey: true } },
  { name: 'Cmd', modifier: { metaKey: true } },
  { name: 'Alt', modifier: { altKey: true } },
  { name: 'Shift', modifier: { shiftKey: true } },
])('글쇠 하나짜리 단축키는 $name과 함께 누르면 듣지 않는다', ({ modifier }) => {
  render(<Screen />)
  expect(press(document.body, { code: 'KeyF', ...modifier })).toBe(0)
})

it('누르고 있어도 한 번만 듣는다', () => {
  render(<Screen />)
  expect(press(document.body, { code: 'KeyF', repeat: true })).toBe(0)
})

it('Ctrl과 함께 쓰는 단축키는 Mac의 Cmd도 되고, 글을 쓰는 칸에서도 듣는다', () => {
  render(<Screen withCtrl />)
  expect(press(document.body, { code: 'KeyF' })).toBe(0)
  expect(press(document.body, { code: 'KeyF', ctrlKey: true })).toBe(1)
  expect(press(document.body, { code: 'KeyF', metaKey: true })).toBe(1)
  expect(press(screen.getByRole('textbox', { name: '검색' }), { code: 'KeyF', ctrlKey: true })).toBe(1)
})

it('Enter는 포커스가 간 버튼이 먼저 받고, 그 밖에서는 듣는다', () => {
  render(<Screen code="Enter" />)
  expect(press(screen.getByRole('button', { name: '도면' }), { code: 'Enter' })).toBe(0)
  expect(press(document.body, { code: 'Enter' })).toBe(1)
})

it('막아 둔 동안에는 듣지 않고, 포커스가 간 버튼의 기본 동작도 막지 않는다', () => {
  render(<Screen isEnabled={false} />)
  expect(press(document.body, { code: 'KeyF' })).toBe(0)
  expect(fireEvent.keyDown(screen.getByRole('button', { name: '도면' }), { code: 'KeyF' })).toBe(true)
})
