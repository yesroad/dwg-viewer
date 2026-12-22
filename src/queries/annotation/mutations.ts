import { useMutation, useQueryClient } from '@tanstack/react-query'
import { annotationService } from '@/services/storage/annotation'
import { annotationQueries } from './queries'

export function useSaveAnnotation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: annotationService.save,
    // 같은 도면을 다시 열 때 저장소를 다시 읽지 않고 이 값으로 되돌림
    onSuccess: (_, { hash, markups, measurements }) => {
      queryClient.setQueryData(annotationQueries.getDetail(hash).queryKey, { markups, measurements })
    },
  })
}
