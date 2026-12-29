import { queryOptions, useQueryClient, useSuspenseQuery, type QueryClient } from '@tanstack/react-query'
import { getOriginalFile } from '@/services/files'
import { closeKeptDrawing, isKept } from '@/services/keptDrawing'
import { drawingService } from '@/services/storage/drawing'
import { StorageError } from '@/services/storageError'
import type { Drawing, DrawingDetail } from '@/types/drawing'

export const DRAWING_QUERY_KEY = {
  LIST: 'getDrawingList',
  DETAIL: 'getDrawingDetail',
} as const

// 다시 읽을 때마다 Blob이 새 객체로 와서, 바뀌지 않은 도면의 썸네일까지 다시 그리는 것 방지
function reuseUnchanged(previous: Drawing[] = [], next: Drawing[]): Drawing[] {
  const previousByHash = new Map(previous.map((drawing) => [drawing.hash, drawing]))
  return next.map((drawing) => {
    const known = previousByHash.get(drawing.hash)
    return known?.updatedAt === drawing.updatedAt ? known : drawing
  })
}

export const drawingQueries = {
  getList: () =>
    queryOptions({
      queryKey: [DRAWING_QUERY_KEY.LIST],
      queryFn: async ({ client, queryKey }) =>
        reuseUnchanged(client.getQueryData<Drawing[]>(queryKey), await drawingService.getList()),
    }),
  getDetail: (hash: string) =>
    queryOptions({
      queryKey: [DRAWING_QUERY_KEY.DETAIL, hash],
      // 해시가 같으면 내용도 같음. 다른 앱에 다녀올 때마다 다시 읽는 조회라, 100MB 도면의 원본까지 통째로 다시 올리는 것 방지
      queryFn: ({ client, queryKey }) =>
        drawingService.getDetail(hash, client.getQueryData<DrawingDetail>(queryKey)?.file),
    }),
}

export function useGetDrawingList() {
  return useSuspenseQuery(drawingQueries.getList())
}

export function useGetDrawingDetail(hash: string) {
  return useSuspenseQuery(drawingQueries.getDetail(hash))
}

// 지운 도면. 뷰어가 남겨 둔 것이면 닫음
export function forgetDrawing(queryClient: QueryClient, hash: string) {
  queryClient.setQueryData(drawingQueries.getDetail(hash).queryKey, null)
  if (isKept(hash)) closeKeptDrawing()
}

// 목록의 도면에는 파일의 내용이 없어 누를 때 한 번 읽음
export function useReadOriginalFile() {
  const queryClient = useQueryClient()

  return async (hash: string): Promise<File> => {
    const drawing = await queryClient.fetchQuery(drawingQueries.getDetail(hash))
    if (!drawing) throw new StorageError('outdated')
    return getOriginalFile(drawing)
  }
}
