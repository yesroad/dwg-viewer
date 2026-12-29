import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ANNOTATION_QUERY_KEY } from '@/queries/annotation/queries'
import { DRAWING_QUERY_KEY } from '@/queries/drawing/queries'
import { FOLDER_QUERY_KEY } from '@/queries/folder/queries'
import { STORAGE_SPACE_QUERY_KEY } from '@/queries/storageSpace/queries'
import { closeKeptDrawing } from '@/services/keptDrawing'
import { libraryService } from '@/services/storage/library'

export function useClearLibrary() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: libraryService.clear,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: [DRAWING_QUERY_KEY.DETAIL] })
      queryClient.removeQueries({ queryKey: [ANNOTATION_QUERY_KEY.DETAIL] })
      closeKeptDrawing()
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [DRAWING_QUERY_KEY.LIST] })
      void queryClient.invalidateQueries({ queryKey: [FOLDER_QUERY_KEY.LIST] })
      void queryClient.invalidateQueries({ queryKey: [STORAGE_SPACE_QUERY_KEY.FREE] })
    },
  })
}
