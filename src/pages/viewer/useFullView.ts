import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { MEDIA } from '@/constants/media'
import { isWideDrawing } from '@/engine/view'
import { useHotkey } from '@/hooks/useHotkey'
import { useMediaQuery } from '@/hooks/useMediaQuery'

// 막대와 목록을 숨기고 도면만 화면에 채움. 세로로 든 휴대폰에서는 가로로 긴 도면이 막대를 숨겨도 커지지 않아 90도 돌림
export function useFullView() {
  const canTurn = useMediaQuery(MEDIA.uprightTouch)
  const openerRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const [isOpen, setIsOpen] = useState(false)
  const [isTurnOn, setIsTurnOn] = useState(false)

  const open = ({ currentTarget }: MouseEvent<HTMLElement>) => {
    openerRef.current = currentTarget
    flushSync(() => {
      setIsTurnOn(isWideDrawing())
      setIsOpen(true)
    })
    // 누른 버튼이 숨어 포커스가 갈 곳을 잃음
    closeButtonRef.current?.focus()
    // 아이폰의 사파리에는 없는 기능. 없으면 브라우저의 창 안만 채움
    if (document.fullscreenEnabled) void document.documentElement.requestFullscreen()
  }

  const close = () => {
    flushSync(() => setIsOpen(false))
    openerRef.current?.focus()
    if (document.fullscreenElement) void document.exitFullscreen()
  }

  const toggleTurn = () => setIsTurnOn((isOn) => !isOn)

  // Esc나 뒤로 가기로 브라우저가 전체 화면을 먼저 풀었을 때
  const handleFullscreenChange = useEffectEvent(() => {
    if (isOpen && !document.fullscreenElement) close()
  })

  useHotkey('Escape', close, { isEnabled: isOpen })

  useEffect(() => {
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      if (document.fullscreenElement) void document.exitFullscreen()
    }
  }, [])

  return { closeButtonRef, isOpen, open, close, canTurn, isTurned: isOpen && canTurn && isTurnOn, toggleTurn }
}

export type FullView = ReturnType<typeof useFullView>
