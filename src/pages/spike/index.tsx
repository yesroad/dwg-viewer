import type { ChangeEvent } from 'react'
import { useSpikePage } from './useSpikePage'

const STATUS_TEXT = {
  empty: '도면 없음',
  opening: '읽는 중',
  opened: '다 그림',
  failed: '도면을 열지 못함',
} as const

export function SpikePage() {
  const { containerRef, status, openFile } = useSpikePage()

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) void openFile(file)
    // 같은 파일을 다시 골라도 change 이벤트가 나게 하는 초기화
    event.target.value = ''
  }

  return (
    <main className="flex h-dvh flex-col">
      <h1 className="sr-only">시험 화면</h1>
      <div className="flex min-h-14 items-center gap-3 px-4">
        <label className="flex h-11 cursor-pointer items-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
          파일 열기
          <input type="file" className="sr-only" onChange={handleFileChange} />
        </label>
        <output className="text-muted-foreground">{STATUS_TEXT[status]}</output>
      </div>
      <div ref={containerRef} className="min-h-0 flex-1 bg-canvas" />
    </main>
  )
}
