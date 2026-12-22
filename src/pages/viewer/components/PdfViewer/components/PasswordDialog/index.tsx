import { useRef, type SyntheticEvent } from 'react'
import { TextField } from '@/components/common/TextField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

type Props = {
  isOpen: boolean
  // 넣은 비밀번호가 틀려 다시 물을 때
  isWrong: boolean
  onSubmit: (password: string) => void
  onClose: () => void
}

export function PasswordDialog({ isOpen, isWrong, onSubmit, onClose }: Props) {
  const fieldRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(String(new FormData(event.currentTarget).get('password')))
    // 틀려서 다시 물을 때 앞에 넣은 글자에 이어 적지 않게 비우는 처리
    event.currentTarget.reset()
    fieldRef.current?.focus()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      {/* 휴대폰에서 위쪽에 두는 것은 한가운데에 두면 화면 키보드가 버튼과 오류 문구를 가리기 때문 */}
      <DialogContent
        showCloseButton={false}
        className="max-lg:top-[calc(env(safe-area-inset-top)+1rem)] max-lg:translate-y-0"
      >
        <DialogHeader className="mb-4">
          <DialogTitle>비밀번호 입력</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <TextField
            ref={fieldRef}
            label="PDF 비밀번호"
            name="password"
            type="password"
            autoComplete="off"
            enterKeyHint="go"
            error={isWrong ? '비밀번호가 맞지 않아요. 다시 입력해 주세요.' : undefined}
          />
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>취소</DialogClose>
            <Button type="submit">열기</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
