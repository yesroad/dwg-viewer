import type { Ref } from 'react'
import { DeviceRotateIcon, XIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import type { FullView } from '@/pages/viewer/useFullView'
import { FitButton } from '../FitButton'

type Props = Pick<FullView, 'canTurn' | 'isTurned' | 'toggleTurn' | 'close'> & {
  closeButtonRef: Ref<HTMLButtonElement>
}

const ROUND_BUTTON = 'rounded-full border bg-background shadow-md'

// 도면만 보는 동안 떠 있는 버튼. 휴대폰의 카메라와 홈 막대를 피하는 여백은 돌린 방향에 맞춰 자리를 바꿈
export function FullViewTools({ closeButtonRef, canTurn, isTurned, toggleTurn, close }: Props) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 flex flex-col items-end justify-between *:pointer-events-auto *:m-2',
        isTurned
          ? 'pt-[env(safe-area-inset-right)] pr-[env(safe-area-inset-bottom)] pb-[env(safe-area-inset-left)]'
          : 'pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]',
      )}
    >
      <div className="flex gap-2">
        {canTurn && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="화면 회전"
            aria-pressed={isTurned}
            className={ROUND_BUTTON}
            onClick={toggleTurn}
          >
            <DeviceRotateIcon />
          </Button>
        )}
        <Button
          ref={closeButtonRef}
          variant="ghost"
          size="icon"
          aria-label="도면만 보기 끝내기"
          title="끝내기 (Esc)"
          className={ROUND_BUTTON}
          onClick={close}
        >
          <XIcon />
        </Button>
      </div>
      <FitButton />
    </div>
  )
}
