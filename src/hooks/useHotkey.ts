import { useEffect, useEffectEvent } from 'react'

type Options = {
  withCtrl?: boolean
  isEnabled?: boolean
}

const OVERLAYS = '[role="dialog"], [role="alertdialog"], [role="menu"]'
const TEXT_INPUTS = 'input, textarea, select, [contenteditable="true"]'

// 도면 옆에 열어 두고 쓰는 서랍은 겹쳐 뜬 창으로 보지 않음
function isInOverlay(target: Element) {
  const overlay = target.closest(OVERLAYS)
  return overlay !== null && overlay.closest('[data-modal="false"]') === null
}

// 글쇠의 자리(code)로 구분하는 것은 한글 입력 상태에서 F를 누르면 key가 ㄹ로 오기 때문
export function useHotkey(code: string, onPress: () => void, { withCtrl = false, isEnabled = true }: Options = {}) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const isCtrl = event.ctrlKey || event.metaKey
    if (!isEnabled || event.code !== code || isCtrl !== withCtrl) return
    if (event.altKey || event.shiftKey || event.repeat) return
    if (event.target instanceof Element) {
      if (isInOverlay(event.target)) return
      if (!withCtrl && event.target.closest(TEXT_INPUTS)) return
    }
    event.preventDefault()
    onPress()
  })

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])
}
