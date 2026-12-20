import { downloadFile } from './files'

const isDomError = (error: unknown, name: string) => error instanceof DOMException && error.name === name

export function canShareFile(file: File): boolean {
  return 'canShare' in navigator && navigator.canShare({ files: [file] })
}

// 공유 창을 그냥 닫은 것은 실패에서 제외
export async function shareFile(file: File): Promise<void> {
  try {
    await navigator.share({ files: [file] })
  } catch (error) {
    if (!isDomError(error, 'AbortError')) throw error
  }
}

// 공유할 수 있는 형식인지는 눌러 봐야 아는 브라우저가 있어, 거절되면 내려받기로 바꿈
export async function shareOrDownloadFile(file: File): Promise<'shared' | 'downloaded'> {
  if (canShareFile(file)) {
    try {
      await shareFile(file)
      return 'shared'
    } catch (error) {
      if (!isDomError(error, 'NotAllowedError')) throw error
    }
  }
  downloadFile(file)
  return 'downloaded'
}
