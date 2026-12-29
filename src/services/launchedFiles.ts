declare global {
  interface Window {
    // 안드로이드 크롬에 140부터 있는 것
    launchQueue?: { setConsumer: (consumer: (params: { files: FileSystemFileHandle[] }) => void) => void }
  }
}

// 안드로이드 앱이 연결 앱이나 공유로 받은 파일. 크롬이 화면을 연 뒤에 따로 전달하고, 받지 못했으면 빈 배열
export function takeLaunchedFiles(): Promise<File[]> {
  const { launchQueue } = window
  if (!launchQueue) return Promise.resolve([])

  return new Promise((resolve) => {
    launchQueue.setConsumer(({ files }) => resolve(Promise.all(files.map((handle) => handle.getFile()))))
  })
}
