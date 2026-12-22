// 묶는 PNG는 이미 압축되어 있어 다시 압축하지 않고 담기만 함
const STORE_ONLY = 0

export async function zipFiles(files: File[]): Promise<Blob> {
  const { zipSync } = await import('fflate')
  const entries = await Promise.all(
    files.map(async (file) => [file.name, new Uint8Array(await file.arrayBuffer())] as const),
  )
  return new Blob([zipSync(Object.fromEntries(entries), { level: STORE_ONLY })], { type: 'application/zip' })
}
