import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { toast, Toaster } from '@/components/ui/toast'
import { TOAST_TIMEOUT_MS } from '@/constants/limits'
import { router } from '@/router'
import { startOfflineCache } from '@/services/appUpdate'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Toaster timeout={TOAST_TIMEOUT_MS} />
  </StrictMode>,
)

startOfflineCache((applyUpdate) => {
  toast.add({
    title: '새 버전 있음',
    timeout: 0,
    actionProps: { children: '새 버전 적용', onClick: applyUpdate },
  })
})
