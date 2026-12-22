import type { DrawingFormat } from '@/types/drawing'

// PDF 열어 보기를 켠 빌드인지. 켜고 끄는 값은 vite.config.ts의 PDF_VIEW
export const IS_PDF_VIEW_ON = import.meta.env.PDF_VIEW === 'on'

// 열 수 있는 파일의 형식. 확장자도 같은 글자
export const OPENABLE_FORMATS: DrawingFormat[] = IS_PDF_VIEW_ON ? ['dwg', 'dxf', 'pdf'] : ['dwg', 'dxf']

export const OPENABLE_FORMATS_TEXT = OPENABLE_FORMATS.join(', ').toUpperCase()

// 확장자는 맞지만 내용이 다른 파일을 열 때
export const UNSUPPORTED_CONTENT_TEXT = `${IS_PDF_VIEW_ON ? OPENABLE_FORMATS_TEXT : 'DWG나 DXF'} 형식의 내용이 아니에요. 원본 파일을 확인하고 다시 추가해 주세요.`
