// 다른 앱에서 공유로 보낸 파일을 앱이 열릴 때까지 맡아 두는 코드. 빌드가 만드는 서비스 워커(sw.js)가 함께 불러옴
// 서비스 워커에서는 import할 수 없어 src/constants/routes.ts, src/services/sharedFiles.ts와 같은 값을 다시 적음
const SHARE_PATH = '/share'
const OPENED_ADDRESS = '/?shared'
const CACHE_NAME = 'shared-files'

async function keepFiles(request) {
  // 앱이 꺼내지 못하고 남은 것이 새로 받은 것 대신 열리는 일 방지
  await caches.delete(CACHE_NAME)
  const cache = await caches.open(CACHE_NAME)
  const headers = { 'Content-Type': request.headers.get('Content-Type') }
  await cache.put(SHARE_PATH, new Response(await request.blob(), { headers }))
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'POST' || new URL(request.url).pathname !== SHARE_PATH) return

  // 저장 공간이 모자라 맡아 두지 못해도 앱은 열어야, 받지 못했다고 알릴 수 있음
  const keeping = keepFiles(request).catch(console.error)
  event.respondWith(keeping.then(() => Response.redirect(OPENED_ADDRESS, 303)))
})
