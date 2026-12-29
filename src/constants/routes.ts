export const ROUTES = {
  library: '/',
  viewer: '/viewer/:hash',
  settings: '/settings',
} as const

export const FOLDER_PARAM = 'folder'

// 다른 앱에서 공유로 보낸 파일이 들어오는 주소. 화면 없이 서비스 워커가 받아 도면 목록을 엶
export const SHARE_PATH = '/share'
// 공유로 열렸다는 표시. public/shareTarget.js가 붙임
export const SHARED_PARAM = 'shared'
// 안드로이드 앱이 파일을 받아 열었다는 표시. scripts/buildAndroidApp.ts가 앱에 넣음
export const OPENED_PARAM = 'opened'
