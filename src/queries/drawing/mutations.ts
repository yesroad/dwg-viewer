import { useMutation, useQueryClient } from '@tanstack/react-query'
import { annotationQueries, forgetAnnotations } from '@/queries/annotation/queries'
import { drawingService } from '@/services/storage/drawing'
import { requestPersistentStorage } from '@/services/storageSpace'
import { DRAWING_QUERY_KEY, drawingQueries } from './queries'

export function useCreateDrawing() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: drawingService.create,
    onSuccess: (drawing) => {
      queryClient.setQueryData(drawingQueries.getDetail(drawing.hash).queryKey, drawing)
      void requestPersistentStorage()
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [DRAWING_QUERY_KEY.LIST] })
    },
  })
}

export function useUpdateDrawing() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: drawingService.update,
    onSuccess: (drawing) => {
      queryClient.setQueryData(
        drawingQueries.getDetail(drawing.hash).queryKey,
        (detail) => detail && { ...detail, ...drawing },
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [DRAWING_QUERY_KEY.LIST] })
    },
  })
}

export function useRemoveDrawing() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: drawingService.remove,
    onSuccess: (_, hash) => {
      queryClient.setQueryData(drawingQueries.getDetail(hash).queryKey, null)
      forgetAnnotations(queryClient, annotationQueries.getDetail(hash).queryKey)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [DRAWING_QUERY_KEY.LIST] })
    },
  })
}
