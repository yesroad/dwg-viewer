import { useMutation, useQueryClient } from '@tanstack/react-query'
import { settingService } from '@/services/storage/setting'
import { settingQueries } from './queries'

export function useUpdateSetting() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: settingService.update,
    // 저장을 기다리지 않고 화면부터 바꿈. 저장하지 못해도 다음에 열 때 기억하지 못할 뿐이라 되돌리지 않음
    onMutate: ({ name, value }) => {
      queryClient.setQueryData(
        settingQueries.getDetail().queryKey,
        (settings) => settings && { ...settings, [name]: value },
      )
    },
  })
}
