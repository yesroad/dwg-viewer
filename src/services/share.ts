// 크롬 계열에서 공유할 수 있는 종류 가운데 앱이 다루는 것. 도면 파일(DWG, DXF)은 공유할 수 없는 종류
const CHROMIUM_SHAREABLE = /\.(?:png|pdf)$/i

// 크롬 계열은 어떤 파일을 물어도 된다고 답한 뒤 공유 창을 열 때 거절하기 때문에 종류를 직접 확인. userAgentData는 크롬 계열에만 있는 값
export function canShareFile(name: string): boolean {
  if (!('canShare' in navigator)) return false
  if ('userAgentData' in navigator && !CHROMIUM_SHAREABLE.test(name)) return false
  return navigator.canShare({ files: [new File([], name)] })
}

// 공유 창을 그냥 닫은 것은 실패에서 제외. 보냈으면 true
export async function shareFiles(files: File[]): Promise<boolean> {
  try {
    await navigator.share({ files })
    return true
  } catch (error) {
    const isClosed = error instanceof DOMException && error.name === 'AbortError'
    if (!isClosed) throw error
    return false
  }
}
