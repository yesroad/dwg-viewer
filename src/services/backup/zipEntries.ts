import { mapInOrder } from '@/utils/inOrder'

const END_SIGNATURE = 0x06054b50
const END_SIZE = 22
const COMMENT_MAX_SIZE = 0xffff
const ENTRY_SIGNATURE = 0x02014b50
const ENTRY_SIZE = 46
const LOCAL_SIZE = 30
const STORED = 0

type Entry = { name: string; size: number; offset: number }

const readView = async (blob: Blob) => new DataView(await blob.arrayBuffer())

async function readDirectory(zip: Blob): Promise<Entry[] | null> {
  const tail = await readView(zip.slice(Math.max(0, zip.size - END_SIZE - COMMENT_MAX_SIZE)))
  let end = tail.byteLength - END_SIZE
  while (end >= 0 && tail.getUint32(end, true) !== END_SIGNATURE) end -= 1
  if (end < 0) return null

  const count = tail.getUint16(end + 10, true)
  const start = tail.getUint32(end + 16, true)
  const directory = await readView(zip.slice(start, start + tail.getUint32(end + 12, true)))
  const entries: Entry[] = []
  let at = 0
  while (entries.length < count) {
    if (at + ENTRY_SIZE > directory.byteLength || directory.getUint32(at, true) !== ENTRY_SIGNATURE) return null
    const nameEnd = at + ENTRY_SIZE + directory.getUint16(at + 28, true)
    if (nameEnd > directory.byteLength || directory.getUint16(at + 10, true) !== STORED) return null
    entries.push({
      name: new TextDecoder().decode(directory.buffer.slice(at + ENTRY_SIZE, nameEnd)),
      size: directory.getUint32(at + 24, true),
      offset: directory.getUint32(at + 42, true),
    })
    at = nameEnd + directory.getUint16(at + 30, true) + directory.getUint16(at + 32, true)
  }
  return entries
}

// 압축 없이 담은 ZIP의 파일마다 그 자리만 가리키는 조각. 내용은 읽을 때 하나씩 메모리에 올라옴. ZIP이 아니거나 잘렸으면 null.
// fflate의 흘려 푸는 방식은 도면 속에 ZIP의 표식과 같은 바이트가 있으면 거기서 파일을 끊어, 끝에 있는 목차로 자리를 찾음
export async function readZipEntries(zip: Blob): Promise<Map<string, Blob> | null> {
  const entries = await readDirectory(zip)
  if (!entries) return null
  const files = await mapInOrder(entries, async ({ name, size, offset }) => {
    const header = await readView(zip.slice(offset, offset + LOCAL_SIZE))
    if (header.byteLength < LOCAL_SIZE) return null
    const start = offset + LOCAL_SIZE + header.getUint16(26, true) + header.getUint16(28, true)
    return start + size <= zip.size ? ([name, zip.slice(start, start + size)] as const) : null
  })
  return files.includes(null) ? null : new Map(files.filter((file) => file !== null))
}
