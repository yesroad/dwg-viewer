import { createPortal } from 'react-dom'
import { DownloadSimpleIcon } from '@phosphor-icons/react'

export function DropHint() {
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-black/50">
      <p className="flex items-center gap-2 rounded-overlay bg-popover px-6 py-4 font-semibold shadow-md">
        <DownloadSimpleIcon className="text-[20px] text-primary" />
        여기에 놓으면 도면을 열어요
      </p>
    </div>,
    document.body,
  )
}
