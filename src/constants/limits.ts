export const DRAW_TIMEOUT_MS = 600_000
export const TOAST_TIMEOUT_MS = 4000

// 넘으면 열기 전에 알림. 휴대폰에서 메모리가 모자라 화면이 꺼질 수 있는 크기
export const LARGE_DRAWING_BYTES = 8 * 1024 * 1024

// 엔진이 한 번에 처리하는 객체 수. 기본값(10)이면 작은 도면도 100번에 나눠 처리하면서 매번 화면을 기다려 몇 배 느려짐
export const OPEN_CHUNK_SIZE = 1000

export const CLICK_TOLERANCE_PX = 4
export const WHEEL_ZOOM_SPEED = 5
export const PINCH_ZOOM_SPEED = 1

export const IMAGE_LONG_SIDE = 4000
export const SHARE_IMAGE_LONG_SIDE = 4000
export const PRINT_IMAGE_LONG_SIDE = 4000
export const THUMBNAIL_WIDTH = 240

export const FOLDER_NAME_MAX_LENGTH = 40

export const MOVE_LIST_MAX_INDENT = 6
