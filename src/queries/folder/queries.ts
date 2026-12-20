import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { folderService } from '@/services/storage/folder'

export const FOLDER_QUERY_KEY = {
  LIST: 'getFolderList',
} as const

export const folderQueries = {
  getList: () =>
    queryOptions({
      queryKey: [FOLDER_QUERY_KEY.LIST],
      queryFn: folderService.getList,
    }),
}

export function useGetFolderList() {
  return useSuspenseQuery(folderQueries.getList())
}
