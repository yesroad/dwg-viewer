import type { BackupProblem } from '@/types/backup'

export const BACKUP_ERROR_MESSAGE: Record<BackupProblem | 'tooLarge', { title: string; description: string }> = {
  invalid: {
    title: '백업을 가져오지 못했어요',
    description: '이 앱에서 만든 백업이 아니거나 파일이 손상됐어요. 백업 파일을 다시 받아 골라 주세요.',
  },
  newer: {
    title: '백업을 가져오지 못했어요',
    description: '더 새로운 버전의 앱에서 만든 백업이에요. 앱을 새로고침해 업데이트한 뒤 다시 골라 주세요.',
  },
  tooLarge: {
    title: '백업을 만들지 못했어요',
    description: '백업 파일은 4 GB까지 만들 수 있어요. 안 쓰는 도면을 삭제하고 다시 시도해 주세요.',
  },
}

export const EXPORT_FAILURE_MESSAGE = {
  title: '백업을 만들지 못했어요',
  description: '기기의 메모리나 저장 공간이 부족할 수 있어요. 다른 탭과 앱을 닫고 다시 시도해 주세요.',
}

export const OPEN_FAILURE_MESSAGE = {
  title: '백업 파일을 읽지 못했어요',
  description: '파일이 옮겨졌거나 아직 다 받지 않았을 수 있어요. 기기에 저장한 뒤 다시 골라 주세요.',
}

export const IMPORT_FAILURE_MESSAGE = {
  title: '백업을 다 가져오지 못했어요',
  description: '저장 공간이 부족할 수 있어요. 공간을 비우고 같은 파일을 다시 가져오면 남은 것만 이어서 넣어요.',
}
