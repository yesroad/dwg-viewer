import { AcApDocManager, AcEdMobileInteractionStrategy, AcEdViewMode } from '@mlightcad/cad-simple-viewer'
import { CLICK_TOLERANCE_PX, PINCH_ZOOM_SPEED, WHEEL_ZOOM_SPEED } from '@/constants/limits'

// 왼쪽 버튼으로 끌면 선택 상자를 그리는 것이 엔진의 기본. 객체를 고르는 기능이 없는 앱이라, 끌면 늘 도면이 움직이는 방식
function setupPointer(host: HTMLElement) {
  const { curView } = AcApDocManager.instance
  // 엔진이 휠에 맞춘 속도를 손가락에도 써서, 두 손가락을 2배로 벌리면 32배로 커지는 문제
  const setZoomSpeed = (speed: number) => {
    curView.activeLayoutView['_cameraControls'].zoomSpeed = speed
  }

  let pressed = { x: 0, y: 0 }
  // 한 번만 정해 두지 않는 것은 도면을 열거나 배치를 바꿀 때마다, 그리고 측정을 시작할 때 엔진이 처음 값으로 되돌리기 때문
  host.addEventListener(
    'pointerdown',
    (event) => {
      pressed = { x: event.clientX, y: event.clientY }
      curView.mode = AcEdViewMode.PAN
      if (event.pointerType === 'touch') setZoomSpeed(PINCH_ZOOM_SPEED)
    },
    { capture: true },
  )
  host.addEventListener('wheel', () => setZoomSpeed(WHEEL_ZOOM_SPEED), { capture: true, passive: true })
  // 측정 중에 도면을 끌어 옮기면 손을 뗀 자리에 점이 찍히는 문제
  curView.canvas.addEventListener(
    'click',
    (event) => {
      const moved = Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y)
      if (moved > CLICK_TOLERANCE_PX) event.stopImmediatePropagation()
    },
    { capture: true },
  )
  // 휴대폰에서 누르고 잠깐 있다가 끌면 이동 대신 선택 상자가 그려지는 문제
  AcEdMobileInteractionStrategy.prototype.canIdleTouchBox = () => false
}

// 도면을 한 번 누른 뒤에는 엔진이 글쇠를 먼저 받아서 Ctrl+9에 제 명령줄을 띄우고 Ctrl+C에 객체 고르기를 시작하기 때문.
// 점을 받는 중이 아닐 때의 글쇠는 앱의 단축키로만 쓰는 방식
function setupKeyboard() {
  const { curView } = AcApDocManager.instance
  const keyHandler = curView['_keyHandler']
  const handleKeyDown = keyHandler.handleKeyDown.bind(keyHandler)
  keyHandler.handleKeyDown = (event: KeyboardEvent) => curView.editor.isActive && handleKeyDown(event)
}

export function setupInput(host: HTMLElement): void {
  setupPointer(host)
  setupKeyboard()
}
