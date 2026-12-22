import { createCipheriv, createHash, randomBytes } from 'node:crypto'

// 크기의 단위는 pt. 글은 왼쪽 위부터 한 줄씩
type PdfPage = { width: number; height: number; rotate?: number; texts?: string[] }

export const A4: PdfPage = { width: 595, height: 842 }
export const WIDE_A1: PdfPage = { width: 2384, height: 1684 }
// 세로 용지를 돌려 놓아 가로로 보이는 쪽
export const TURNED_A3: PdfPage = { width: 842, height: 1191, rotate: 90 }

export const FRAME_MARGIN = 20
const FIRST_PAGE = 6

// 파일에 넣지 않은 한글 폰트. 기기의 폰트로 그리고, 글자를 읽으려면 PDF.js의 글자 번호 표가 있어야 함
const KOREAN_FONT = [
  '<< /Type /Font /Subtype /Type0 /BaseFont /HYGoThic-Medium /Encoding /UniKS-UCS2-H /DescendantFonts [4 0 R] >>',
  '<< /Type /Font /Subtype /CIDFontType0 /BaseFont /HYGoThic-Medium /CIDSystemInfo << /Registry (Adobe) /Ordering (Korea1) /Supplement 1 >> /DW 1000 /FontDescriptor 5 0 R >>',
  '<< /Type /FontDescriptor /FontName /HYGoThic-Medium /Flags 4 /FontBBox [-6 -145 1003 880] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 880 /StemV 93 >>',
]

const toHex = (text: string) => Buffer.from(text, 'utf16le').swap16().toString('hex')

// 빨간 테두리와 검은 글
function draw({ width, height, texts = [] }: PdfPage) {
  const frame = `2 w 1 0 0 RG ${FRAME_MARGIN} ${FRAME_MARGIN} ${width - FRAME_MARGIN * 2} ${height - FRAME_MARGIN * 2} re S`
  const lines = texts.map((text, index) => `BT /F1 12 Tf 60 ${height - 80 - index * 40} Td <${toHex(text)}> Tj ET`)
  return [frame, ...lines].join('\n')
}

// 비밀번호로 잠그는 계산(AES-256). 내용만 잠그고, 쓰지 않는 소유자 비밀번호의 자리는 0으로 채움
function createLock(password: string) {
  const key = randomBytes(32)
  const checkSalt = randomBytes(8)
  const keySalt = randomBytes(8)
  const hash = (salt: Buffer) => createHash('sha256').update(password).update(salt).digest()
  const keyCipher = createCipheriv('aes-256-cbc', hash(keySalt), Buffer.alloc(16)).setAutoPadding(false)
  const user = Buffer.concat([hash(checkSalt), checkSalt, keySalt]).toString('hex')
  const userKey = Buffer.concat([keyCipher.update(key), keyCipher.final()]).toString('hex')
  const owner = `/O <${'00'.repeat(48)}> /OE <${'00'.repeat(32)}> /Perms <${'00'.repeat(16)}>`
  return {
    dictionary: `<< /Filter /Standard /V 5 /R 5 /Length 256 /P -4 /U <${user}> /UE <${userKey}> ${owner} /CF << /StdCF << /CFM /AESV3 /Length 32 >> >> /StmF /StdCF /StrF /Identity >>`,
    encrypt: (text: string) => {
      const iv = randomBytes(16)
      const cipher = createCipheriv('aes-256-cbc', key, iv)
      return Buffer.concat([iv, cipher.update(text), cipher.final()]).toString('latin1')
    },
  }
}

// 바이트 수와 글자 수가 같은 latin1 글로 이어 붙임
export function createPdf(pages: PdfPage[], password?: string): Buffer {
  const lock = password === undefined ? undefined : createLock(password)
  const pageIds = Array.from(pages.keys(), (index) => FIRST_PAGE + index * 2)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    ...KOREAN_FONT,
    ...pages.flatMap((page, index) => {
      const drawing = draw(page)
      const stream = lock ? lock.encrypt(drawing) : drawing
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] /Rotate ${page.rotate ?? 0} /Contents ${pageIds[index] + 1} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`,
        `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      ]
    }),
  ]
  let content = '%PDF-1.7\n'
  const offsets = objects.map((body, index) => {
    const offset = content.length
    content += `${index + 1} 0 obj\n${body}\nendobj\n`
    return offset
  })
  const count = objects.length + 1
  const table = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  const encryption = lock ? `/Encrypt ${lock.dictionary} /ID [<00> <00>]` : ''
  content += `xref\n0 ${count}\n0000000000 65535 f \n${table}trailer\n<< /Size ${count} /Root 1 0 R ${encryption} >>\nstartxref\n${content.length}\n%%EOF\n`
  return Buffer.from(content, 'latin1')
}

export const THREE_PAGES = createPdf([
  { ...A4, texts: ['1층 평면도', '사무실'] },
  { ...WIDE_A1, texts: ['2층 평면도', '사 무 실', '화장실'] },
  { ...TURNED_A3, texts: ['3층 평면도', '사무실 창고'] },
])
