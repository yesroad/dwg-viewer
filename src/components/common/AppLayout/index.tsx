import type { ReactNode } from 'react'
import { FolderOpenIcon, ToolboxIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { Link, Outlet, useLocation } from 'react-router'
import { ROUTES } from '@/constants/routes'

type Props = {
  library: ReactNode
  tools: ReactNode
}

const MENUS = [
  { path: ROUTES.library, label: '도면', Icon: FolderOpenIcon },
  { path: ROUTES.tools, label: '도구', Icon: ToolboxIcon },
] as const

export function AppLayout({ library, tools }: Props) {
  const { pathname } = useLocation()

  const currentMenu = pathname.startsWith(ROUTES.tools) ? ROUTES.tools : ROUTES.library
  const isListScreen = pathname === currentMenu

  return (
    <div className="mx-auto flex h-dvh max-w-[1920px] flex-col lg:flex-row">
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
          {MENUS.map(({ path, label, Icon }) => (
            <Link
              key={path}
              to={path}
              aria-current={path === currentMenu ? 'page' : undefined}
              className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-2xs font-semibold text-muted-foreground -outline-offset-2 aria-[current=page]:text-foreground lg:min-h-segment lg:flex-row lg:gap-2 lg:rounded-md lg:text-sm lg:hover:text-foreground lg:aria-[current=page]:bg-background lg:aria-[current=page]:shadow-sm dense:min-h-8"
            >
              <Icon className="text-[24px] lg:text-[16px]" />
              {label}
            </Link>
          ))}
        </nav>
        {currentMenu === ROUTES.tools ? tools : library}
      </aside>
      <main className={cn('flex min-h-0 min-w-0 flex-1 flex-col', isListScreen && 'max-lg:hidden')}>
        <Outlet />
      </main>
    </div>
  )
}
