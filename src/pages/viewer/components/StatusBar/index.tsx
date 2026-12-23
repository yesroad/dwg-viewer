import type { ReactNode } from 'react'
import { CircleHalfIcon } from '@phosphor-icons/react'
import { BACKGROUND_LABEL } from '@/constants/background'
import type { Background } from '@/types/engine'
import { CursorPoint } from './components/CursorPoint'
import { ZoomPercent } from './components/ZoomPercent'

type Props = {
  // 왼쪽 자리. 평소에는 배치 탭, 점을 받는 동안에는 안내
  leading: ReactNode
  background: Background
  isDisabled: boolean
  onBackgroundChange: (background: Background) => void
}

export function StatusBar({ leading, background, isDisabled, onBackgroundChange }: Props) {
  return (
    <>
      {leading}
      <div className="ml-auto flex shrink-0 items-center gap-3 pl-3 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
        <CursorPoint />
        <ZoomPercent />
        <label className="flex items-center gap-1">
          <CircleHalfIcon className="text-[15px]" />
          <select
            aria-label="배경"
            value={background}
            disabled={isDisabled}
            className="h-control cursor-pointer rounded-control bg-transparent px-1 text-foreground hover:bg-muted"
            onChange={(event) => onBackgroundChange(event.target.value as Background)}
          >
            {Object.entries(BACKGROUND_LABEL).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </>
  )
}
