// 기기의 공간이 모자랄 때 브라우저가 저장된 도면을 지우지 않게 하는 요청
export function requestPersistentStorage(): Promise<boolean> {
  return navigator.storage.persist()
}

// 이 브라우저에 더 저장할 수 있는 크기(바이트). iOS 16의 사파리에는 재는 기능이 없어 null
export async function getFreeSpace(): Promise<number | null> {
  if (!('estimate' in navigator.storage)) return null

  const { quota = 0, usage = 0 } = await navigator.storage.estimate()
  return quota - usage
}
