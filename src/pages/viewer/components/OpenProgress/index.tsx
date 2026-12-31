import { useEffect, useState } from 'react'

type Props = { percentage: number; startedAt: number }

export function OpenProgress({ percentage, startedAt }: Props) {
  const [elapsed, setElapsed] = useState(() => Math.max(0, Math.floor((Date.now() - startedAt) / 1000)))

  useEffect(() => {
    const update = () => setElapsed(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)))
    update()
    const timer = window.setInterval(update, 250)
    return () => window.clearInterval(timer)
  }, [startedAt])

  // 엔진의 진행률은 도면을 읽는 데까지. 다 읽은 뒤에도 화면에 그리는 일이 남아, 큰 도면은 100%에서 오래 머무름
  const isDrawing = percentage >= 100

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-canvas p-6 text-center text-white">
      {!isDrawing && <p className="text-3xl leading-tight font-bold tabular-nums">{percentage}%</p>}
      {/* DWG를 해석하는 몇 초 동안은 값이 그대로라, 멈춘 것으로 보이지 않게 깜빡임 */}
      <progress
        aria-label="도면 읽기"
        max={100}
        value={percentage}
        className="h-1 w-48 animate-pulse appearance-none overflow-hidden rounded-full bg-current/20 [&::-moz-progress-bar]:bg-current [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-current"
      />
      <p className={isDrawing ? 'text-lg font-bold' : 'text-xs opacity-70'}>
        {isDrawing ? '도면을 그리는 중이에요' : '도면을 읽는 중이에요'}
      </p>
      <p className="text-xs tabular-nums opacity-70" role="timer">
        {elapsed}초 지났어요
      </p>
    </div>
  )
}
