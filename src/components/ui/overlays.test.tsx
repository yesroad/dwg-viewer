import type { ReactElement } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogTrigger } from './alert-dialog'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './dialog'
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from './drawer'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './dropdown-menu'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from './popover'
import { toast, Toaster } from './toast'

const OVERLAYS: { name: string; role: string; element: ReactElement }[] = [
  {
    name: '다이얼로그',
    role: 'dialog',
    element: (
      <Dialog>
        <DialogTrigger>열기</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogTitle>새 폴더</DialogTitle>
          <button type="button">만들기</button>
        </DialogContent>
      </Dialog>
    ),
  },
  {
    name: '확인 창',
    role: 'alertdialog',
    element: (
      <AlertDialog>
        <AlertDialogTrigger>열기</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>폴더 삭제</AlertDialogTitle>
          <button type="button">삭제</button>
        </AlertDialogContent>
      </AlertDialog>
    ),
  },
  {
    name: '시트',
    role: 'dialog',
    element: (
      <Drawer>
        <DrawerTrigger>열기</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>레이어</DrawerTitle>
          <button type="button">전체 켜기</button>
        </DrawerContent>
      </Drawer>
    ),
  },
  {
    name: '누른 자리의 창',
    role: 'dialog',
    element: (
      <Popover>
        <PopoverTrigger>열기</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>측정</PopoverTitle>
          <button type="button">거리</button>
        </PopoverContent>
      </Popover>
    ),
  },
  {
    name: '메뉴',
    role: 'menu',
    element: (
      <DropdownMenu>
        <DropdownMenuTrigger>열기</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>도면 정보</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
]

describe.each(OVERLAYS)('$name', ({ role, element }) => {
  it('버튼을 누르면 열리고, Esc로 닫히면 포커스가 연 버튼으로 돌아온다', async () => {
    render(element)
    const trigger = screen.getByRole('button', { name: '열기' })
    trigger.focus()
    fireEvent.click(trigger)

    const popup = await screen.findByRole(role)
    await waitFor(() => expect(popup.contains(document.activeElement)).toBe(true))

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole(role)).not.toBeInTheDocument())
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})

describe('토스트', () => {
  it('띄운 알림이 보이고 닫기 버튼으로 사라진다', async () => {
    render(<Toaster />)
    toast.add({ title: '도면을 저장했어요' })

    expect(await screen.findByText('도면을 저장했어요')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('알림 닫기'))
    await waitFor(() => expect(screen.queryByText('도면을 저장했어요')).not.toBeInTheDocument())
  })
})
