// 파일의 구역과 객체가 저마다 뒤에 붙이는 검사값의 크기. 파서는 값이 틀려도 콘솔에 알리기만 하고 똑같이 읽으므로 맞추지 않음
export const CRC_SIZE = 2

// 위치표는 2,040바이트를 넘지 않는 쪽으로 나뉘고 빈 쪽으로 끝남. 쪽의 앞 2바이트는 크기
const PAGE_SIZE_LENGTH = 2
const PAGE_LIMIT = 2000

export type ObjectMap = { handles: Uint32Array<ArrayBuffer>; offsets: Uint32Array<ArrayBuffer> }

// 객체마다의 핸들과 파일 안의 자리. 바로 앞의 객체에서 떨어진 만큼만 적혀 있고, 쪽마다 0에서 다시 시작함.
// 바이트의 맨 위 비트는 뒤에 더 이어진다는 표시. 적힌 크기에서 빈 쪽으로 끝나지 않으면 깨진 것
export function readObjectMap(bytes: Uint8Array, start: number, size: number): ObjectMap | undefined {
  const handles = new Uint32Array(size >> 1)
  const offsets = new Uint32Array(size >> 1)
  let count = 0
  let index = start
  let pageSize = 0
  while (index < start + size) {
    pageSize = (bytes[index] << 8) | bytes[index + 1]
    const pageEnd = index + pageSize
    let handle = 0
    let offset = 0
    for (index += PAGE_SIZE_LENGTH; index < pageEnd; count++) {
      let unit = 1
      for (; bytes[index] & 0x80; unit *= 128) handle += (bytes[index++] & 0x7f) * unit
      handle += bytes[index++] * unit
      let distance = 0
      for (unit = 1; bytes[index] & 0x80; unit *= 128) distance += (bytes[index++] & 0x7f) * unit
      distance += (bytes[index] & 0x3f) * unit
      offset += bytes[index++] & 0x40 ? -distance : distance
      handles[count] = handle
      offsets[count] = offset
    }
    index += CRC_SIZE
  }
  if (index !== start + size || pageSize !== PAGE_SIZE_LENGTH) return undefined
  return { handles: handles.slice(0, count), offsets: offsets.slice(0, count) }
}

export function writeObjectMap({ handles, offsets }: ObjectMap): Uint8Array {
  const bytes: number[] = []
  let page: number[] = []
  const closePage = () => {
    const size = page.length + PAGE_SIZE_LENGTH
    bytes.push(size >> 8, size & 0xff, ...page, 0, 0)
    page = []
  }
  for (let index = 0; index < handles.length; index++) {
    const isPageStart = page.length === 0
    let left = handles[index] - (isPageStart ? 0 : handles[index - 1])
    for (; left > 0x7f; left = Math.floor(left / 128)) page.push((left % 128) | 0x80)
    page.push(left)
    const moved = offsets[index] - (isPageStart ? 0 : offsets[index - 1])
    for (left = Math.abs(moved); left > 0x3f; left = Math.floor(left / 128)) page.push((left % 128) | 0x80)
    page.push(moved < 0 ? left | 0x40 : left)
    if (page.length > PAGE_LIMIT) closePage()
  }
  if (page.length > 0) closePage()
  closePage()
  return Uint8Array.from(bytes)
}
