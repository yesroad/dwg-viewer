import { useEffect, useEffectEvent } from 'react'

type Options = {
  withCtrl?: boolean
  isEnabled?: boolean
}

const OVERLAYS = '[role="dialog"], [role="alertdialog"], [role="menu"]'
const TEXT_INPUTS = 'input, textarea, select, [contenteditable="true"]'

// 글쇠의 자리(code)로 구분하는 것은 한글 입력 상태에서 F를 누르면 key가 ㄹ로 오기 때문
export function useHotkey(code: string, onPress: () => void, { withCtrl = false, isEnabled = true }: Options = {}) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const isCtrl = event.ctrlKey || event.metaKey
    if (!isEnabled || event.code !== code || isCtrl !== withCtrl) return
    if (event.altKey || event.shiftKey || event.repeat) return
    if (event.target instanceof Element && event.target.closest(withCtrl ? OVERLAYS : `${OVERLAYS}, ${TEXT_INPUTS}`)) {
      return
    }
    event.preventDefault()
    onPress()
  })

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])
}
