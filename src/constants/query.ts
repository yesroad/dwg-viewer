export const QUERY_CONFIG = {
  // 저장된 자료는 앱이 바꿀 때만 달라짐. 다른 탭에서 바꾼 것은 이 탭으로 돌아올 때 다시 읽음
  STALE_TIME: Infinity,
  REFETCH_ON_WINDOW_FOCUS: 'always',
  // 인터넷이 없어도 기기 안의 자료를 읽고 쓰기 위한 값
  NETWORK_MODE: 'always',
  RETRY: false,
} as const
