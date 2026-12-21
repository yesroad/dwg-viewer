import { SHARE_PATH } from '@/constants/routes'

// 서비스 워커에 들어가는 public/shareTarget.js와 같은 이름
const CACHE_NAME = 'shared-files'

// 서비스 워커가 맡아 둔 파일을 꺼냄. 받은 파일이 없으면 빈 배열
export async function takeSharedFiles(): Promise<File[]> {
  const received = await caches.match(SHARE_PATH, { cacheName: CACHE_NAME })
  if (!received) return []

  const form = await received.formData()
  await caches.delete(CACHE_NAME)
  return [...form.values()].filter((value) => value instanceof File)
}
