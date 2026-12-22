import { useEffect, useEffectEvent } from 'react'

type Options = {
  withCtrl?: boolean
  isEnabled: boolean
}

const OVERLAYS = '[role="dialog"], [role="alertdialog"], [role="menu"]'
const TEXT_INPUTS =
  'input:not([type="checkbox"], [type="radio"]), textarea, select, [contenteditable]:not([contenteditable="false"])'
// 포커스가 간 버튼과 링크에서는 단축키보다 Enter로 그것을 누르는 쪽이 먼저
const ENTER_TARGETS = 'button:not(:disabled), a[href], [role="button"], [role="link"]'

// 도면 옆에 열어 두고 쓰는 서랍은 겹쳐 뜬 창으로 보지 않음
function isInOverlay(target: Element) {
  const overlay = target.closest(OVERLAYS)
  return overlay !== null && overlay.closest('[data-modal="false"]') === null
}

// 글쇠의 자리(code)로 구분하는 것은 한글 입력 상태에서 F를 누르면 key가 ㄹ로 오기 때문
export function useHotkey(code: string, onPress: () => void, { withCtrl = false, isEnabled }: Options) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const isCtrl = event.ctrlKey || event.metaKey
    if (!isEnabled || event.code !== code || isCtrl !== withCtrl) return
    // 한글을 조합하는 중의 글쇠. 입력 칸 밖으로 올라온 것도 글자를 쓰는 중
    if (event.altKey || event.shiftKey || event.repeat || event.isComposing) return
    if (event.target instanceof Element) {
      if (isInOverlay(event.target)) return
      if (!withCtrl && event.target.closest(TEXT_INPUTS)) return
      if (code === 'Enter' && event.target.closest(ENTER_TARGETS)) return
    }
    event.preventDefault()
    onPress()
  })

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])
}
