import { createBrowserRouter, type RouteObject } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { LibraryPage } from '@/pages/library'
import { NotFoundPage } from '@/pages/not-found'
import { ToolsPage } from '@/pages/tools'

export const routes: RouteObject[] = [
  { path: ROUTES.library, element: <LibraryPage /> },
  { path: ROUTES.tools, element: <ToolsPage /> },
  { path: '*', element: <NotFoundPage /> },
]

export const router = createBrowserRouter(routes)
