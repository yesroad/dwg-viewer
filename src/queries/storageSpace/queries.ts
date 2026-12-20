import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { getFreeSpace } from '@/services/storageSpace'

export const STORAGE_SPACE_QUERY_KEY = {
  FREE: 'getFreeSpace',
} as const

export const storageSpaceQueries = {
  getFree: () =>
    queryOptions({
      queryKey: [STORAGE_SPACE_QUERY_KEY.FREE],
      queryFn: getFreeSpace,
      // 앱 밖에서도 달라지는 값
      staleTime: 0,
    }),
}

export function useGetFreeSpace() {
  return useSuspenseQuery(storageSpaceQueries.getFree())
}
