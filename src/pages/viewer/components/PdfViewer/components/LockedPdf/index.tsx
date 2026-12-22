import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ViewerMessage } from '@/pages/viewer/components/ViewerMessage'
import { PasswordDialog } from '../PasswordDialog'

type Props = { isWrong: boolean; onSubmit: (password: string) => void }

export function LockedPdf({ isWrong, onSubmit }: Props) {
  const [isAsking, setIsAsking] = useState(true)

  return (
    <>
      <ViewerMessage
        title="비밀번호가 걸린 PDF예요"
        description="비밀번호를 입력하면 볼 수 있어요. 비밀번호는 저장하지 않아요."
      >
        <Button onClick={() => setIsAsking(true)}>비밀번호 입력</Button>
      </ViewerMessage>
      <PasswordDialog isOpen={isAsking} isWrong={isWrong} onSubmit={onSubmit} onClose={() => setIsAsking(false)} />
    </>
  )
}
