import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ANNOTATION_QUERY_KEY } from '@/queries/annotation/queries'
import { DRAWING_QUERY_KEY } from '@/queries/drawing/queries'
import { FOLDER_QUERY_KEY } from '@/queries/folder/queries'
import { SETTING_QUERY_KEY } from '@/queries/setting/queries'
import { STORAGE_SPACE_QUERY_KEY } from '@/queries/storageSpace/queries'
import type { OpenedBackup } from '@/services/backup/importBackup'
import { requestPersistentStorage } from '@/services/storageSpace'
import type { ImportResult } from '@/types/backup'

// 백업 코드는 쓸 때만 불러옴
export function useExportBackup() {
  return useMutation<File, Error>({
    mutationFn: async () => (await import('@/services/backup/exportBackup')).exportBackup(),
  })
}

export function useOpenBackup() {
  return useMutation<OpenedBackup, Error, File>({
    mutationFn: async (file) => (await import('@/services/backup/importBackup')).openBackup(file),
  })
}

export function useImportBackup() {
  const queryClient = useQueryClient()

  return useMutation<ImportResult, Error, { opened: OpenedBackup; keepsDeviceMarks: boolean }>({
    mutationFn: async ({ opened, keepsDeviceMarks }) =>
      (await import('@/services/backup/importBackup')).importBackup(opened, keepsDeviceMarks),
    onSuccess: () => void requestPersistentStorage(),
    // 도중에 멈춰도 그때까지 넣은 것은 남아 있어 실패해도 다시 읽음
    onSettled: () => {
      queryClient.removeQueries({ queryKey: [DRAWING_QUERY_KEY.DETAIL] })
      queryClient.removeQueries({ queryKey: [ANNOTATION_QUERY_KEY.DETAIL] })
      void queryClient.invalidateQueries({ queryKey: [DRAWING_QUERY_KEY.LIST] })
      void queryClient.invalidateQueries({ queryKey: [FOLDER_QUERY_KEY.LIST] })
      void queryClient.invalidateQueries({ queryKey: [SETTING_QUERY_KEY.DETAIL] })
      void queryClient.invalidateQueries({ queryKey: [STORAGE_SPACE_QUERY_KEY.FREE] })
    },
  })
}
