export function ViewerPage() {
  return (
    <section aria-label="뷰어" className="flex min-h-0 flex-1">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 bg-canvas p-6 text-center text-white">
          <p className="text-lg leading-snug font-bold dense:font-semibold">열린 도면이 없어요</p>
          <p className="text-sm opacity-70">왼쪽 목록에서 도면을 고르세요.</p>
        </div>
      </div>
      <aside aria-label="도면 패널" className="w-72 shrink-0 border-l max-xl:hidden" />
    </section>
  )
}
