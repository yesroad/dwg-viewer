export type DrawingFormat = 'dwg' | 'dxf'

export type OpenFailure = 'damaged' | 'unsupported'

export type DrawingSummary = {
  entityCount: number
  layouts: string[]
  replacedFonts: string[]
}

export type Drawing = {
  hash: string
  name: string
  size: number
  format: DrawingFormat
  version: string | null
  folderId: string | null
  thumbnail: Blob | null
  summary: DrawingSummary | null
  openFailure: OpenFailure | null
  openedAt: string
  createdAt: string
  updatedAt: string
}

// 원본 파일의 내용까지 읽은 도면
export type DrawingDetail = Drawing & { file: Blob }
