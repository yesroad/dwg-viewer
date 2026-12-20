import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { settingService } from '@/services/storage/setting'

export const SETTING_QUERY_KEY = {
  DETAIL: 'getSettings',
} as const

export const settingQueries = {
  getDetail: () =>
    queryOptions({
      queryKey: [SETTING_QUERY_KEY.DETAIL],
      queryFn: settingService.getDetail,
    }),
}

export function useGetSettings() {
  return useSuspenseQuery(settingQueries.getDetail())
}
