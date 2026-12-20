import { createBrowserRouter, type RouteObject } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { LibraryPage } from '@/pages/library'
import { NotFoundPage } from '@/pages/not-found'
import { ToolsPage } from '@/pages/tools'

export const routes: RouteObject[] = [
  { path: ROUTES.library, element: <LibraryPage /> },
  { path: ROUTES.tools, element: <ToolsPage /> },
  {
    path: ROUTES.spike,
    lazy: { Component: async () => (await import('@/pages/spike')).SpikePage },
    hydrateFallbackElement: <p>불러오는 중이에요</p>,
  },
  { path: '*', element: <NotFoundPage /> },
]

export const router = createBrowserRouter(routes)
