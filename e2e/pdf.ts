import { inflateSync } from 'node:zlib'

type PdfImage = { isMask: boolean; data: Buffer }

// <FEFF...>는 UTF-16BE의 16진수, (...)는 쓴 그대로
function decodeText(value: string) {
  if (value.startsWith('(')) return value.slice(1, -1)
  return Buffer.from(value.slice(5, -1), 'hex').swap16().toString('utf16le')
}

const readLength = (header: string) => Number(/\/Length (\d+)/.exec(header)?.[1])

// 쪽과 용지 크기도 압축된 객체 묶음 안에 있어 스트림을 모두 풀어 읽음. 스트림의 길이만큼 건너뛰어, 그림 자료 속 글자를 PDF의 글로 잘못 읽지 않음
export function readPdf(content: Buffer) {
  const raw = content.toString('latin1')
  const parts: string[] = []
  const images: PdfImage[] = []
  const streamStart = /(?<!end)stream\r?\n/g
  let end = 0
  for (let match = streamStart.exec(raw); match; match = streamStart.exec(raw)) {
    const header = raw.slice(raw.lastIndexOf(' obj', match.index), match.index)
    const start = match.index + match[0].length
    const stream = content.subarray(start, start + readLength(header))
    const data = header.includes('/FlateDecode') ? inflateSync(stream) : stream
    parts.push(raw.slice(end, match.index))
    if (header.includes('/Subtype /Image')) images.push({ isMask: header.includes('/DeviceGray'), data })
    else parts.push(data.toString('latin1'))
    end = start + stream.length
    streamStart.lastIndex = end
  }
  parts.push(raw.slice(end))
  const text = parts.join('\n')
  const readTexts = (pattern: RegExp) => [...text.matchAll(pattern)].map(([, value]) => decodeText(value))
  return {
    text,
    pageCount: text.match(/\/Type \/Page\b/g)?.length ?? 0,
    pageSizes: [...text.matchAll(/\/MediaBox \[([^\]]*)\]/g)].map(([, box]) => box.trim().split(/\s+/).map(Number)),
    fontCount: text.match(/\/Type \/Font\b/g)?.length ?? 0,
    // 문자는 외곽선으로 그리고, 찾기와 복사에 쓰는 글자를 따로 붙임
    texts: readTexts(/\/ActualText (<[\dA-Fa-f]*>|\([^)]*\))/g),
    layers: readTexts(/\/Type \/OCG\s+\/Name (<[\dA-Fa-f]*>|\([^)]*\))/g),
    // 그림을 놓는 자리. 크기와 위치(도면 좌표)
    imagePlacements: [...text.matchAll(/([-\d.]+) 0 0 ([-\d.]+) ([-\d.]+) ([-\d.]+) cm\s*\/Im\d+ Do/g)].map((match) =>
      match.slice(1).map(Number),
    ),
    images,
  }
}

// PDF에 든 그림에서 마크업의 주황과 측정선의 파랑에 가까운 점의 수. markup.ts의 countMarkColors와 같은 기준
export function countPdfMarkColors(images: PdfImage[]) {
  let orange = 0
  let blue = 0
  for (const { isMask, data } of images) {
    if (isMask) continue
    for (let i = 0; i < data.length; i += 3) {
      const red = data[i]
      const green = data[i + 1]
      const bluePart = data[i + 2]
      if (red > 200 && green > 80 && green < 160 && bluePart < 80) orange += 1
      if (bluePart > 150 && bluePart > red * 1.5 && green < 200) blue += 1
    }
  }
  return { orange, blue }
}
