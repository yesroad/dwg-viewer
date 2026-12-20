import { createSearchParams, generatePath } from 'react-router'
import { FOLDER_PARAM, ROUTES } from '@/constants/routes'

export function toFolderSearch(folderId: string | null): string {
  return folderId === null ? '' : `?${createSearchParams({ [FOLDER_PARAM]: folderId })}`
}

// 뷰어에서 돌아왔을 때 같은 폴더가 보이게 폴더 위치를 함께 넣은 주소. state는 뷰어의 뒤로 버튼이 들어온 길을 되짚어도 되는지 구분하는 값
export function toDrawingLink(hash: string, folderId: string | null) {
  return {
    to: { pathname: generatePath(ROUTES.viewer, { hash }), search: toFolderSearch(folderId) },
    state: { isListBehind: true },
  }
}
