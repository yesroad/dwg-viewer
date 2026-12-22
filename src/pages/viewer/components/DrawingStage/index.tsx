import type { ReactNode, Ref } from 'react'
import { cn } from 'cn'

type Props = {
  ref: Ref<HTMLDivElement>
  isTurned: boolean
  // 도면과 버튼 사이에서 손가락을 받는 판
  pad?: ReactNode
  children: ReactNode
}

// 도면과 그 위에 떠 있는 버튼. 돌려 보면 함께 돌아가, 휴대폰을 옆으로 눕히면 바로 보임
export function DrawingStage({ ref, isTurned, pad, children }: Props) {
  return (
    <div
      className={cn(
        'absolute inset-0',
        isTurned && 'right-auto bottom-auto h-[100cqw] w-[100cqh] origin-top-left translate-x-[100cqw] rotate-90',
      )}
    >
      {/* isolate는 엔진이 도면 위에 띄우는 측정선과 측정값의 쌓임 순서를 안에 가두는 값. 빼면 떠 있는 버튼이 그 밑에 깔려 눌리지 않는 문제 */}
      <div ref={ref} className="absolute inset-0 isolate" />
      {pad}
      {children}
    </div>
  )
}
