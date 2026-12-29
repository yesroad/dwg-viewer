import { StrictMode } from 'react'
import { IconContext } from '@phosphor-icons/react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { toast, Toaster } from '@/components/ui/toast'
import { TOAST_TIMEOUT_MS } from '@/constants/limits'
import { QueryProvider } from '@/providers/queryProvider'
import { router } from '@/router'
import { keepAndroidApp, keepInstallPrompt } from '@/services/appInstall'
import { startOfflineCache } from '@/services/appUpdate'
import './index.css'

keepInstallPrompt()
keepAndroidApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IconContext value={{ size: '1em', weight: 'bold', 'aria-hidden': true }}>
      <QueryProvider>
        <RouterProvider router={router} />
      </QueryProvider>
      <Toaster timeout={TOAST_TIMEOUT_MS} />
    </IconContext>
  </StrictMode>,
)

startOfflineCache((applyUpdate) => {
  toast.add({
    title: '새 버전이 있어요',
    timeout: 0,
    actionProps: { children: '업데이트', onClick: applyUpdate },
  })
})
