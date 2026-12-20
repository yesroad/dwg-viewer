// 앱에 실은 도면 폰트와, 폰트가 적혀 있지 않은 기본 스타일에 엔진이 폰트 대신 넣어 둔 스타일 이름
const NOT_REPLACED = /^(?:noto ?sans ?(?:cjk )?kr|standard$)/i

const getFontKey = (font: string) => font.toLowerCase().replace(/\.(?:shx|tt[cf]|otf)$/, '')

// 문자 스타일에 적힌 폰트 가운데 도면 폰트로 바꿔 그린 것. 같은 폰트가 대소문자나 확장자만 달리 적힌 것은 하나로 봄
export function getReplacedFonts(fonts: string[]): string[] {
  const replaced = new Map<string, string>()
  for (const font of fonts) {
    const key = getFontKey(font)
    if (key !== '' && !NOT_REPLACED.test(font) && !replaced.has(key)) replaced.set(key, font)
  }
  return [...replaced.values()]
}
