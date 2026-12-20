import { createBrowserRouter, type RouteObject } from 'react-router'
import { AppLayout } from '@/components/common/AppLayout'
import { ROUTES } from '@/constants/routes'
import { LibraryPage } from '@/pages/library'
import { NotFoundPage } from '@/pages/not-found'
import { ToolsPage } from '@/pages/tools'
import { ViewerPage } from '@/pages/viewer'

export const routes: RouteObject[] = [
  {
    element: <AppLayout library={<LibraryPage />} tools={<ToolsPage />} />,
    children: [
      { path: ROUTES.library, element: <ViewerPage /> },
      { path: ROUTES.viewer, element: <ViewerPage /> },
      { path: ROUTES.tools, element: <ViewerPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export const router = createBrowserRouter(routes)
