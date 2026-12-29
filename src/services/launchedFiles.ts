import { HEADER_BYTES, isDrawingFile, readDrawingHeader } from '@/utils/drawingFile'

declare global {
  interface Window {
    // 안드로이드 크롬에 140부터 있는 것
    launchQueue?: { setConsumer: (consumer: (params: { files: FileSystemFileHandle[] }) => void) => void }
  }
}

// 크롬이 151까지 파일 이름 자리에 넣는 content URI의 끝부분. 폴더 경로까지 %로 적혀 있거나 번호만 있음
function readName(name: string): string {
  if (!name.includes('%')) return name

  try {
    return decodeURIComponent(name).replace(/^.*[/:]/, '')
  } catch {
    // 옛 사이트에서 받아 한글이 EUC-KR의 %로 적힌 진짜 이름
    return name
  }
}

async function restoreName(file: File): Promise<File> {
  const name = readName(file.name)
  if (isDrawingFile(name)) return new File([file], name)
  if (name.includes('.')) return file

  const header = readDrawingHeader(await file.slice(0, HEADER_BYTES).arrayBuffer())
  if (!header) return file

  const title = /^\d+$/.test(name) ? '이름 없는 도면' : name
  return new File([file], `${title}.${header.format}`)
}

// 안드로이드 앱이 연결 앱이나 공유로 받은 파일. 크롬이 화면을 연 뒤에 따로 전달하고, 받지 못했으면 빈 배열
export function takeLaunchedFiles(): Promise<File[]> {
  const { launchQueue } = window
  if (!launchQueue) return Promise.resolve([])

  return new Promise((resolve) => {
    launchQueue.setConsumer(({ files }) =>
      resolve(Promise.all(files.map(async (handle) => restoreName(await handle.getFile())))),
    )
  })
}
