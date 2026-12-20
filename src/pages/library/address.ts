import { createSearchParams, generatePath, type Location } from 'react-router'
import { FOLDER_PARAM, ROUTES } from '@/constants/routes'

// 뒤로 버튼이 온 길을 되짚어도 되는지 구분하는 값
const FROM_APP = { isAppBehind: true }

export function toFolderSearch(folderId: string | null): string {
  return folderId === null ? '' : `?${createSearchParams({ [FOLDER_PARAM]: folderId })}`
}

// 돌아왔을 때 같은 폴더가 보이게 폴더 위치를 함께 넣은 주소
export function toDrawingLink(hash: string, folderId: string | null) {
  return {
    to: { pathname: generatePath(ROUTES.viewer, { hash }), search: toFolderSearch(folderId) },
    state: FROM_APP,
  }
}

// 설정을 보던 중에 다시 누르면 같은 기록을 덮어쓰므로 처음 들어온 길의 값을 그대로 둠
export function toSettingsLink(folderId: string | null, { pathname, state }: Location) {
  return {
    to: { pathname: ROUTES.settings, search: toFolderSearch(folderId) },
    state: pathname === ROUTES.settings ? state : FROM_APP,
  }
}
