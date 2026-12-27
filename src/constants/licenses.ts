import { IS_PDF_VIEW_ON } from './fileFormat'

type License = { name: string; license: string }

const PDF_VIEW_LICENSES: License[] = [
  { name: 'PDF.js(PDF 열기)', license: 'Apache-2.0' },
  { name: 'Adobe CMap, Foxit 기호 폰트, JBIG2, OpenJPEG(PDF 자료)', license: 'BSD, Apache-2.0' },
]

// 앱에 들어 있는 부품. 개발할 때만 쓰는 부품까지 적은 표는 docs/spec/stack.md
export const LICENSES: readonly License[] = [
  { name: 'React, React Router', license: 'MIT' },
  { name: 'TanStack Query', license: 'MIT' },
  { name: 'shadcn/ui, Base UI, cn', license: 'MIT' },
  { name: 'Tailwind CSS, tw-animate-css', license: 'MIT' },
  { name: 'class-variance-authority', license: 'Apache-2.0' },
  { name: 'Phosphor Icons', license: 'MIT' },
  { name: 'idb', license: 'ISC' },
  { name: 'Workbox', license: 'MIT' },
  { name: 'MLightCAD(도면 엔진)', license: 'MIT' },
  { name: 'pdf-lib, fontkit(PDF 만들기)', license: 'MIT' },
  { name: 'pako(압축)', license: 'MIT, Zlib' },
  { name: 'fflate(ZIP 묶기)', license: 'MIT' },
  { name: 'three.js', license: 'MIT' },
  { name: 'LibreDWG(DWG 읽기)', license: 'GPL-3.0' },
  ...(IS_PDF_VIEW_ON ? PDF_VIEW_LICENSES : []),
  { name: 'Pretendard(화면 폰트)', license: 'OFL-1.1' },
  { name: 'Noto Sans KR(도면 폰트)', license: 'OFL-1.1' },
]
