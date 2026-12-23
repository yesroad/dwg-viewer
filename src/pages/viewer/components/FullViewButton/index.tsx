import type { MouseEvent } from 'react'
import { ArrowsOutSimpleIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

type Props = { isDisabled?: boolean; onClick: (event: MouseEvent<HTMLElement>) => void }

// 휴대폰의 위 막대에 놓는 버튼. PC는 도구 막대에 있음
export function FullViewButton({ isDisabled, onClick }: Props) {
  return (
    <Button variant="ghost" size="icon" aria-label="도면만 보기" disabled={isDisabled} onClick={onClick}>
      <ArrowsOutSimpleIcon />
    </Button>
  )
}
