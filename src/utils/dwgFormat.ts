import { DWG_FORMATS } from '@/constants/dwgFormat'

type FormatText = { name: string; description: string }

export function describeFormat(version: string | null): FormatText {
  if (version === null) return { name: '버전 표시 없음', description: '파일에 버전이 적혀 있지 않아요.' }

  const listed = DWG_FORMATS.find((format) => format.version === version)
  if (listed) return { name: listed.name, description: `AutoCAD ${listed.years}의 형식 (${version})` }

  return DWG_FORMATS.every((format) => version < format.version)
    ? { name: '2000 이전 형식', description: `AutoCAD R14까지의 형식 (${version})` }
    : { name: '알 수 없는 형식', description: `앱의 형식 표에 없는 버전이에요 (${version})` }
}
