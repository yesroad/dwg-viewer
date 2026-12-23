import type { ReactNode, Ref } from 'react'
import { DeviceRotateIcon, XIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import type { FullView } from '@/pages/viewer/hooks/useFullView'
import { FitButton } from '../FitButton'

type Props = Pick<FullView, 'canTurn' | 'isTurned' | 'toggleTurn' | 'close'> & {
  closeButtonRef: Ref<HTMLButtonElement>
  onFit: () => void
  // 버튼과 같은 줄에 떠 있는 측정값이나 쪽 넘기기
  children: ReactNode
}

const ROUND_BUTTON = 'rounded-full border bg-background shadow-md'

// 도면만 보는 동안 떠 있는 버튼. 휴대폰의 카메라와 홈 막대를 피하는 여백은 돌린 방향에 맞춰 자리를 바꿈
export function FullViewTools({ closeButtonRef, canTurn, isTurned, toggleTurn, close, onFit, children }: Props) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 flex flex-col justify-between *:m-2',
        isTurned
          ? 'pt-[env(safe-area-inset-right)] pr-[env(safe-area-inset-bottom)] pb-[env(safe-area-inset-left)] pl-[env(safe-area-inset-top)]'
          : 'pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]',
      )}
    >
      {/* 폭이 좁아 한 줄에 다 놓지 못하면 버튼은 그대로 두고 나머지만 아래 줄로 */}
      <div className="flex flex-wrap-reverse items-end gap-2">
        {children}
        <div className="pointer-events-auto ml-auto flex gap-2">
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
      </div>
      <FitButton className="pointer-events-auto self-end" onClick={onFit} />
    </div>
  )
}
