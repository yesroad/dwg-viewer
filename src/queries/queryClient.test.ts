// @vitest-environment node
import { MutationObserver, onlineManager } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { folderService } from '@/services/storage/folder'
import { clearStorage } from '@/test/storage'
import { folderQueries } from './folder/queries'
import { createQueryClient } from './queryClient'

beforeEach(clearStorage)
afterEach(() => onlineManager.setOnline(true))

test('인터넷이 끊겨도 저장된 자료를 읽고 씀', async () => {
  onlineManager.setOnline(false)
  const client = createQueryClient()

  await new MutationObserver(client, { mutationFn: folderService.create }).mutate({ name: '오피스', parentId: null })
  const folders = await client.fetchQuery(folderQueries.getList())

  expect(folders.map((folder) => folder.name)).toEqual(['오피스'])
})
