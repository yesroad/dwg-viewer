import { useState, type ReactNode } from 'react'
import { FolderOpenIcon, ToolboxIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { Link, Outlet, useLocation } from 'react-router'
import { StorageBoundary } from '@/components/common/StorageBoundary'
import { ROUTES } from '@/constants/routes'

type Props = {
  library: ReactNode
  tools: ReactNode
}

export function AppLayout({ library, tools }: Props) {
  const { pathname, search } = useLocation()
  const [lastLibraryAddress, setLastLibraryAddress] = useState<string>(ROUTES.library)

  const isToolsMenu = pathname.startsWith(ROUTES.tools)
  const isListScreen = pathname === ROUTES.library || pathname === ROUTES.tools
  const address = pathname + search
  const menus = [
    { label: '도면', Icon: FolderOpenIcon, list: library, to: lastLibraryAddress, isCurrent: !isToolsMenu },
    { label: '도구', Icon: ToolboxIcon, list: tools, to: ROUTES.tools, isCurrent: isToolsMenu },
  ]

  // 도구에 다녀와도 보던 폴더와 도면으로 돌아오기 위한 기억
  if (!isToolsMenu && address !== lastLibraryAddress) setLastLibraryAddress(address)

  return (
    // 화면을 채워 보는 동안 그 밑의 버튼에 포커스가 가지 않게 숨김
    <div className="mx-auto flex h-dvh max-w-[1920px] flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] has-data-full-view:invisible lg:flex-row">
      <aside
        className={cn(
          'flex min-h-0 flex-1 flex-col lg:w-80 lg:flex-none lg:border-r dense:w-64',
          !isListScreen && 'max-lg:hidden',
        )}
      >
        <p className="flex h-bar shrink-0 items-center px-gutter text-lg font-bold max-lg:hidden">CAD 유틸</p>
        <nav
          aria-label="주 메뉴"
          className="flex shrink-0 border-t pb-[env(safe-area-inset-bottom)] max-lg:order-last lg:mx-3 lg:mb-1 lg:gap-1 lg:rounded-control lg:border-0 lg:bg-muted lg:p-1"
        >
          {menus.map(({ label, Icon, to, isCurrent }) => (
            <Link
              key={label}
              to={to}
              aria-current={isCurrent ? 'page' : undefined}
              className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-2xs font-semibold text-muted-foreground -outline-offset-2 aria-[current=page]:text-foreground lg:min-h-segment lg:flex-row lg:gap-2 lg:rounded-md lg:text-sm lg:hover:text-foreground lg:aria-[current=page]:bg-background lg:aria-[current=page]:shadow-sm dense:min-h-8"
            >
              <Icon className="text-[24px] lg:text-[16px]" />
              {label}
            </Link>
          ))}
        </nav>
        {/* 안 보이는 목록도 그려 두는 것은 검색어와 훑던 자리가 남고, 어느 화면에서든 파일을 끌어다 놓을 수 있게 하기 위한 것 */}
        {menus.map(({ label, list, isCurrent }) => (
          <div key={label} className={cn('flex min-h-0 flex-1 flex-col', !isCurrent && 'hidden')}>
            <StorageBoundary>{list}</StorageBoundary>
          </div>
        ))}
      </aside>
      <main className={cn('flex min-h-0 min-w-0 flex-1 flex-col', isListScreen && 'max-lg:hidden')}>
        <Outlet />
      </main>
    </div>
  )
}
