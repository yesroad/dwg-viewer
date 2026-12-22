import type { Settings } from '@/types/setting'
import type { StorageErrorReason } from '@/types/storage'

export const DB_NAME = 'cad-util'

// 백업 파일의 구조 버전과 같은 값
export const DB_VERSION = 2

export const DEFAULT_SETTINGS: Settings = {
  libraryTab: 'folder',
  lengthUnit: 'mm',
  backgrounds: { model: 'dark', layout: 'light' },
  lastBackupAt: null,
}

export const STORAGE_ERROR_MESSAGE: Record<StorageErrorReason, { title: string; description: string }> = {
  full: {
    title: '저장하지 못했어요',
    description: '기기의 저장 공간이 부족해요. 안 쓰는 도면을 삭제하고 다시 시도해 주세요.',
  },
  outdated: {
    title: '목록이 바뀌었어요',
    description: '다른 창에서 먼저 옮기거나 지웠어요. 목록을 확인하고 다시 시도해 주세요.',
  },
  invalidName: {
    title: '같은 이름의 폴더가 있어요',
    description: '한 위치에 같은 이름을 둘 수 없어요. 이름을 바꾸고 다시 시도해 주세요.',
  },
  unavailable: {
    title: '저장소를 열지 못했어요',
    description: '브라우저가 저장을 막았을 수 있어요. 시크릿 창이 아닌지 확인하고 새로고침해 주세요.',
  },
}
