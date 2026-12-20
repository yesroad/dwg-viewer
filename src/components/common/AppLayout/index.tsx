import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Outlet, useLocation } from 'react-router'
import { StorageBoundary } from '@/components/common/StorageBoundary'
import { ROUTES } from '@/constants/routes'

type Props = { library: ReactNode }

export function AppLayout({ library }: Props) {
  const { pathname } = useLocation()

  const isLibraryScreen = pathname === ROUTES.library

  return (
    // 화면을 채워 보는 동안 그 밑의 버튼에 포커스가 가지 않게 숨김
    <div className="mx-auto flex h-dvh max-w-[1920px] flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] has-data-full-view:invisible lg:flex-row">
      {/* 휴대폰의 뷰어에서도 목록을 그려 두는 것은 검색어와 훑던 자리가 남게 하기 위한 것 */}
      <aside
        className={cn(
          'flex min-h-0 flex-1 flex-col lg:w-80 lg:flex-none lg:border-r dense:w-64',
          !isLibraryScreen && 'max-lg:hidden',
        )}
      >
        <p className="flex h-bar shrink-0 items-center px-gutter text-lg font-bold max-lg:hidden">도면 뷰어</p>
        <StorageBoundary>{library}</StorageBoundary>
      </aside>
      <main className={cn('flex min-h-0 min-w-0 flex-1 flex-col', isLibraryScreen && 'max-lg:hidden')}>
        <Outlet />
      </main>
    </div>
  )
}
