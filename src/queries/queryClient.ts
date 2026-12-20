import { QueryClient } from '@tanstack/react-query'
import { QUERY_CONFIG } from '@/constants/query'
import type { StorageError } from '@/services/storageError'

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: StorageError
  }
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: QUERY_CONFIG.STALE_TIME,
        refetchOnWindowFocus: QUERY_CONFIG.REFETCH_ON_WINDOW_FOCUS,
        networkMode: QUERY_CONFIG.NETWORK_MODE,
        retry: QUERY_CONFIG.RETRY,
      },
      mutations: { networkMode: QUERY_CONFIG.NETWORK_MODE },
    },
  })
}
