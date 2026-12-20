// 기기의 공간이 모자랄 때 브라우저가 저장된 도면을 지우지 않게 하는 요청
export function requestPersistentStorage(): Promise<boolean> {
  return navigator.storage.persist()
}
