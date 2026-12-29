import type { ReactNode } from 'react'
import { CaretLeftIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { HelpButton } from '@/components/common/HelpButton'
import { Button } from '@/components/ui/button'
import { useGoBack } from '@/hooks/useGoBack'
import type { HelpTopicId } from '@/types/help'

export type ViewerBars = {
  layoutTabs?: ReactNode
  // 휴대폰의 위 막대에서 도움말 버튼의 앞과 뒤
  fullViewButton?: ReactNode
  menu?: ReactNode
  toolbar?: ReactNode
  tools?: ReactNode
  status?: ReactNode
  panel?: ReactNode
  // 측정이나 마크업으로 점을 받는 중
  isCommandRunning?: boolean
  // 휴대폰에서 점을 받는 동안 엔진의 입력 패널이 덮는 자리. 없애면 도면 영역의 크기가 바뀌어 도면이 움직임
  isToolsHidden?: boolean
}

type Props = {
  name: string
  // 도면을 여는 동안에도 빈 막대를 두는 것은 다 연 뒤에 도면 영역의 크기가 바뀌지 않게 하기 위한 것
  bars?: ViewerBars
  // 도면 영역이 나머지 화면을 모두 덮음. 덮인 것을 숨기는 일은 AppLayout이 함
  isFullView?: boolean
  // 도면의 바탕색과 맞추는 값. 영역의 높이가 소수이면 화면의 마지막 줄에 이 색이 비치는데, 다르면 흰 도면 아래에 어두운 줄로 보임
  canvasClassName?: string
  helpTopicId?: HelpTopicId
  children: ReactNode
}

export function ViewerShell({
  name,
  bars,
  isFullView = false,
  canvasClassName = 'bg-canvas',
  helpTopicId = 'view',
  children,
}: Props) {
  const goBack = useGoBack()

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 flex-wrap items-center gap-x-1 border-b px-2 lg:hidden sideways:flex-nowrap">
          <Button variant="ghost" size="icon" aria-label="도면 목록" onClick={goBack}>
            <CaretLeftIcon />
          </Button>
          <h1 className="min-w-0 flex-1 truncate text-lg leading-(--spacing-bar) font-bold">{name}</h1>
          {bars && (
            <div className="order-last h-15 min-w-0 basis-full sideways:order-none sideways:h-auto sideways:max-w-1/2 sideways:basis-auto">
              {bars.layoutTabs}
            </div>
          )}
          {bars?.fullViewButton}
          <HelpButton topicId={helpTopicId} isDisabled={bars?.isCommandRunning} />
          {bars?.menu}
        </header>
        <header className="flex h-bar shrink-0 items-center gap-1 border-b px-3 max-lg:hidden">
          <h1 className="min-w-0 flex-1 truncate px-1 text-lg font-semibold">{name}</h1>
          {bars?.toolbar ?? <HelpButton topicId={helpTopicId} />}
        </header>
        <div className="flex min-h-0 flex-1 flex-col sideways:flex-row">
          <div
            data-full-view={isFullView || undefined}
            className={cn(
              'relative min-h-0 min-w-0 flex-1',
              isFullView && '[container-type:size] visible fixed inset-0 z-40',
              canvasClassName,
            )}
          >
            {children}
          </div>
          {bars && (
            <div
              role="toolbar"
              aria-label="도면 도구"
              className={cn(
                'box-content grid min-h-15 shrink-0 auto-cols-fr grid-flow-col border-t pb-[env(safe-area-inset-bottom)] lg:hidden sideways:box-border sideways:w-18 sideways:grid-flow-row sideways:auto-rows-fr sideways:border-t-0 sideways:border-l sideways:pb-0',
                bars.isToolsHidden && 'invisible',
              )}
            >
              {bars.tools}
            </div>
          )}
        </div>
        {bars && (
          <div className="flex h-bar shrink-0 items-center gap-1 border-t px-2 max-lg:hidden dense:h-10">
            {bars.status}
          </div>
        )}
      </div>
      {bars && (
        <aside aria-label="도면 자료" className="flex w-72 shrink-0 flex-col border-l max-xl:hidden">
          {bars.panel}
        </aside>
      )}
    </div>
  )
}
