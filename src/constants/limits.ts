export const DRAW_TIMEOUT_MS = 600_000
// 알림이 저절로 닫히는 시간. 눌러야 하는 버튼이 있는 알림만 부르는 쪽에서 0(닫히지 않음)으로 둠
export const TOAST_TIMEOUT_MS = 1000

// 넘으면 열기 전에 알림. 휴대폰에서 메모리가 모자라 화면이 꺼질 수 있는 크기
export const LARGE_DRAWING_BYTES = 8 * 1024 * 1024

// 뷰어를 떠나도 닫지 않고 남겨 두는 도면의 크기. 남겨 둔 동안 탭이 파일 크기의 8배쯤 되는 메모리를 계속 쓰기 때문에 두는 한도
export const KEPT_DRAWING_MAX_BYTES = 150 * 1024 * 1024

// 엔진이 한 번에 처리하는 객체 수. 기본값(10)이면 작은 도면도 100번에 나눠 처리하면서 매번 화면을 기다려 몇 배 느려짐
export const OPEN_CHUNK_SIZE = 1000

// 화면에서 이보다 작은 문자는 그리지 않음. 점 하나보다 작아 알아볼 수 없는데, 문자가 많은 도면에서는 화면을 움직일 때마다 그리는 일의 대부분을 차지하는 크기
export const MIN_TEXT_PIXELS = 1

export const CLICK_TOLERANCE_PX = 4
export const WHEEL_ZOOM_SPEED = 5
export const PINCH_ZOOM_SPEED = 1

// 연속 거리를 재는 동안 보이는 구간 수. 휴대폰에서 두 줄을 넘지 않아 도면을 덜 가리는 값
export const LIVE_SEGMENT_COUNT = 3

// 폭이 높이의 몇 배부터 가로로 긴 도면으로 볼지. 정사각형에 가까우면 돌려도 커지지 않음
export const WIDE_DRAWING_RATIO = 1.2

// PDF를 가장 크게 볼 때 1pt(1/72인치)가 차지하는 px. A0에 적힌 2mm 글자가 60px로 보이는 크기
export const PAGE_MAX_SCALE = 10
// 쪽이 작아 전체 보기에서 이미 크더라도, 전체 보기의 이만큼은 더 확대
export const PAGE_MAX_ZOOM = 4
// 전체 보기의 몇 배부터 PDF의 가장자리를 화면 가운데까지 끌어올 수 있는지
export const PAGE_ROAM_ZOOM = 1.25
// 손을 멈춘 뒤 확대한 부분을 선명하게 다시 그리기까지. 짧으면 움직이는 동안 자꾸 그려 끊김
export const PAGE_REDRAW_DELAY_MS = 150

export const IMAGE_LONG_SIDE = 4000
// 도면 전체를 저장할 때 둘레에 두는 여백. 도면의 긴 변에 대한 비율
export const IMAGE_MARGIN_RATIO = 0.02
export const PRINT_IMAGE_LONG_SIDE = 4000
export const THUMBNAIL_WIDTH = 240
export const THUMBNAIL_HEIGHT = 160

// 크롬 계열이 한 번에 공유하는 파일 수. 넘으면 공유 창을 열지 않고 거절
export const CHROMIUM_SHARE_LIMIT = 10

export const FOLDER_NAME_MAX_LENGTH = 40

// ZIP이 크기를 32비트로 적어 넘으면 읽지 못하는 파일이 됨
export const BACKUP_MAX_BYTES = 4 * 1024 ** 3 - 1

export const MOVE_LIST_MAX_INDENT = 6

export const SEARCH_RESULT_LIMIT = 500
export const SEARCH_LEADING_LENGTH = 8
// 찾은 문자로 이동할 때 맞추는 글자 높이. 글자가 읽히면서 방 하나가 함께 보이는 크기
export const FOUND_LETTER_PX = 12

// 도곽으로 보는 사각형의 긴 변과 짧은 변의 비율. A계열 1.41, 가로로 긴 도면 2:1까지
export const SHEET_RATIO_MIN = 1.15
export const SHEET_RATIO_MAX = 2.25
// 가장 큰 도곽에 견준 긴 변의 비율. A0 도곽 옆의 A4 도곽은 남기고, 그보다 작은 사각형(범례, 표의 칸)은 뺌
export const SHEET_MIN_SIZE_RATIO = 0.2
