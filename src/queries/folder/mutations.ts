import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ANNOTATION_QUERY_KEY, forgetAnnotations } from '@/queries/annotation/queries'
import { DRAWING_QUERY_KEY, forgetDrawing } from '@/queries/drawing/queries'
import { folderService } from '@/services/storage/folder'
import { FOLDER_QUERY_KEY } from './queries'

export function useCreateFolder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: folderService.create,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [FOLDER_QUERY_KEY.LIST] })
    },
  })
}

export function useUpdateFolder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: folderService.update,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [FOLDER_QUERY_KEY.LIST] })
    },
  })
}

export function useRemoveFolder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: folderService.remove,
    onSuccess: (hashes) => hashes.forEach((hash) => forgetDrawing(queryClient, hash)),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [FOLDER_QUERY_KEY.LIST] })
      void queryClient.invalidateQueries({ queryKey: [DRAWING_QUERY_KEY.LIST] })
      void queryClient.invalidateQueries({ queryKey: [DRAWING_QUERY_KEY.DETAIL] })
      forgetAnnotations(queryClient, [ANNOTATION_QUERY_KEY.DETAIL])
    },
  })
}
