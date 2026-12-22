import { queryOptions, useSuspenseQuery, type QueryClient, type QueryKey } from '@tanstack/react-query'
import { annotationService } from '@/services/storage/annotation'

export const ANNOTATION_QUERY_KEY = {
  DETAIL: 'getAnnotation',
} as const

export const annotationQueries = {
  getDetail: (hash: string) =>
    queryOptions({
      queryKey: [ANNOTATION_QUERY_KEY.DETAIL, hash],
      queryFn: () => annotationService.getDetail(hash),
    }),
}

export function useGetAnnotation(hash: string) {
  return useSuspenseQuery(annotationQueries.getDetail(hash))
}

// 지운 도면의 기록. 캐시에 남으면 같은 파일을 다시 넣을 때 지운 마크업이 되살아남. 보고 있는 도면의 기록은 캐시에서 빼면 뷰어가 불러오는 중으로 돌아가므로 다시 읽기로 대신
export function forgetAnnotations(queryClient: QueryClient, queryKey: QueryKey) {
  queryClient.removeQueries({ queryKey, type: 'inactive' })
  void queryClient.invalidateQueries({ queryKey })
}
