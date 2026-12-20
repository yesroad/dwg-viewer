import { cn } from 'cn'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-1 p-6 text-center">
      <h1 className="text-lg leading-snug font-bold dense:font-semibold">페이지를 찾을 수 없어요</h1>
      <p className="text-sm text-muted-foreground">주소가 잘못됐거나 없어진 페이지예요.</p>
      <Link to={ROUTES.library} className={cn(buttonVariants(), 'mt-4')}>
        도면 목록으로 이동
      </Link>
    </main>
  )
}
