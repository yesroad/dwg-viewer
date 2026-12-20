import { Link } from 'react-router'
import { ROUTES } from '@/constants/routes'

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-1 p-6 text-center">
      <h1 className="text-[18px] leading-snug font-bold lg:text-[15px] lg:font-semibold">페이지를 찾을 수 없어요</h1>
      <p className="text-[14px] text-muted-foreground lg:text-[13px]">주소가 잘못됐거나 없어진 페이지예요.</p>
      <Link
        to={ROUTES.library}
        className="mt-4 inline-flex h-13 items-center justify-center rounded-xl bg-primary px-5 text-[16px] font-semibold whitespace-nowrap text-primary-foreground lg:h-9 lg:rounded-lg lg:px-4 lg:text-[13px]"
      >
        도면 목록으로 이동
      </Link>
    </main>
  )
}
