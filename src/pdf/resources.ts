// 글자 번호를 글자로 바꾸는 표와 기호 폰트, 스캔한 그림을 푸는 부품. 빌드가 파일마다 붙인 주소
const URLS = import.meta.glob<string>(
  [
    '/node_modules/pdfjs-dist/cmaps/*.bcmap',
    '/node_modules/pdfjs-dist/standard_fonts/Foxit{Symbol,Dingbats}.pfb',
    '/node_modules/pdfjs-dist/wasm/{jbig2,openjpeg}.wasm',
  ],
  { eager: true, query: '?url&no-inline', import: 'default' },
)

const URL_BY_NAME = new Map(Object.entries(URLS).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]))

// PDF.js가 이름으로 찾는 파일을 앱 안에서 꺼내 줌
export class PdfResources {
  async fetch({ filename }: { filename: string }): Promise<Uint8Array> {
    const url = URL_BY_NAME.get(filename)
    if (!url) throw new Error(`앱에 없는 PDF 자료: ${filename}`)
    const response = await fetch(url)
    if (!response.ok) throw new Error(`PDF 자료를 받지 못함: ${filename}`)
    return new Uint8Array(await response.arrayBuffer())
  }
}
