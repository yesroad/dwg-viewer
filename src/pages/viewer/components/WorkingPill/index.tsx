import { cn } from 'cn'

type Props = { text: string | null; className?: string }

// 금방 끝나는 일에는 깜빡이지 않도록 1초 뒤에 표시. 타이머 대신 CSS 지연을 쓰는 것은 엔진이 도면을 그리는 동안 스크립트가 멈추기 때문
export function WorkingPill({ text, className }: Props) {
  return (
    <output className={cn('pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3', className)}>
      {text && (
        <span className="animate-in rounded-full border bg-background px-4 py-2 text-sm font-medium shadow-md delay-1000 fill-mode-backwards fade-in">
          {text}
        </span>
      )}
    </output>
  )
}
