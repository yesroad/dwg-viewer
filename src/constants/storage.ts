import type { Settings } from '@/types/setting'

export const DB_NAME = 'cad-util'

// 백업 파일의 구조 버전과 같은 값
export const DB_VERSION = 1

export const DEFAULT_SETTINGS: Settings = {
  libraryTab: 'folder',
}
