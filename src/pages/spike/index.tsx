import type { ChangeEvent, ComponentProps } from 'react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import { IMAGE_LONG_SIDES } from '@/constants/limits'
import { DRAWING_FILE_ACCEPT } from '@/utils/drawingFile'
import { OptionSheet } from './components/OptionSheet'
import { useSpikePage } from './useSpikePage'

const STATUS_TEXT = {
  empty: '열린 도면이 없어요',
  opening: '도면을 여는 중이에요',
  opened: '도면을 열었어요',
  failed: '도면을 열지 못했어요',
} as const

const formatSeconds = (ms?: number) => (ms === undefined ? '-' : `${(ms / 1000).toFixed(1)}초`)
const formatMegabytes = (bytes?: number) =>
  bytes === undefined ? '알 수 없음' : `${Math.round(bytes / 1024 / 1024)} MB`

function ToolButton(props: ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      className="h-14 touch-manipulation rounded-none px-1 text-sm whitespace-normal"
      {...props}
    />
  )
}

export function SpikePage() {
  const { containerRef, status, isWorking, isMeasuring, isDisabled, ...page } = useSpikePage()

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) void page.openFile(file)
    // 같은 파일을 다시 골라도 change 이벤트가 나게 하는 초기화
    event.target.value = ''
  }

  return (
    <main className="flex h-dvh flex-col">
      <h1 className="sr-only">시험 화면</h1>
      <div className="flex min-h-14 items-center gap-3 px-4">
        <label className="flex h-11 shrink-0 cursor-pointer items-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
          파일 열기
          <input type="file" accept={DRAWING_FILE_ACCEPT} className="sr-only" onChange={handleFileChange} />
        </label>
        <output className="text-sm text-muted-foreground tabular-nums">
          <span>{isWorking ? '처리 중이에요' : STATUS_TEXT[status]}</span>
          {status === 'opened' && (
            <span className="block">
              열기 {formatSeconds(page.openMs)}, 배치 {formatSeconds(page.switchMs)}, 메모리{' '}
              {formatMegabytes(page.memory)}
            </span>
          )}
        </output>
      </div>
      <div ref={containerRef} className="min-h-0 flex-1 bg-canvas" />
      {/* 휴대폰에서 측정하는 동안 엔진의 입력 패널이 덮는 자리 */}
      <div
        className={cn('grid grid-cols-6 border-t pb-[env(safe-area-inset-bottom)]', isMeasuring && 'max-lg:invisible')}
      >
        <ToolButton disabled={isDisabled} onClick={() => void page.fitDrawing()}>
          전체 보기
        </ToolButton>
        <OptionSheet
          title="배치 전환"
          trigger={<ToolButton disabled={isDisabled} />}
          options={page.layouts.map((layout) => ({
            id: layout.id,
            label: layout.isModel ? '모형' : layout.name,
            isCurrent: layout.id === page.activeLayoutId,
          }))}
          onSelect={(id) => void page.switchLayout(id)}
        />
        <ToolButton disabled={isDisabled} onClick={() => void page.measureDistance()}>
          거리 측정
        </ToolButton>
        <OptionSheet
          title="PNG 저장"
          trigger={<ToolButton disabled={isDisabled} />}
          options={IMAGE_LONG_SIDES.map((longSide) => ({
            id: String(longSide),
            label: `긴 변 ${longSide.toLocaleString()} px`,
          }))}
          onSelect={(id) => void page.saveImage(Number(id))}
        />
        <ToolButton disabled={isDisabled} onClick={() => void page.shareImage()}>
          공유
        </ToolButton>
        <ToolButton disabled={isDisabled} onClick={() => void page.printDrawing()}>
          인쇄
        </ToolButton>
      </div>
    </main>
  )
}
