import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { Toaster } from '@/components/ui/toast'
import { TOAST_TIMEOUT_MS } from '@/constants/limits'
import { router } from '@/router'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Toaster timeout={TOAST_TIMEOUT_MS} />
  </StrictMode>,
)
