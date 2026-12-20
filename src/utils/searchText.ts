import { SEARCH_LEADING_LENGTH } from '@/constants/limits'

const SYMBOLS: Record<string, string> = { c: 'Ø', d: '°', p: '±', '%': '%' }

// 한 줄 문자(TEXT)의 서식 코드. 밑줄(%%u), 윗줄(%%o), 취소선(%%k)은 지우고 기호(%%c)와 글자 번호(%%176)는 보이는 글자로
export function removeFormatCodes(raw: string): string {
  return raw
    .replaceAll(/%%(\d{3}|[cdpuok%])/gi, (_, code: string) =>
      code.length === 3 ? String.fromCharCode(Number(code)) : (SYMBOLS[code.toLowerCase()] ?? ''),
    )
    .replaceAll(/\s+/g, ' ')
    .trim()
}

// 글자 사이를 띄운 문자("사 무 실")가 흔해 공백을 지우고 비교. NFKC는 ㎡와 m2, 전각과 반각을 같게 봄
const normalizeLetter = (letter: string) => letter.normalize('NFKC').toLowerCase().replaceAll(/\s/g, '')

// 글자마다 따로 바꾸는 것은 splitByMatch가 나누는 자리와 어긋나지 않게 하기 위한 것
export function normalizeText(text: string): string {
  return [...text.normalize('NFC')].map(normalizeLetter).join('')
}

export function includesText(text: string, query: string): boolean {
  return normalizeText(text).includes(normalizeText(query))
}

// 처음 맞는 글자를 강조하기 위해 셋으로 나눔. 앞이 길면 줄여, 한 줄짜리 행에서도 맞는 글자가 보이게 함
export function splitByMatch(text: string, query: string): { before: string; match: string; after: string } {
  const letters = [...text.normalize('NFC')]
  // 공백을 지우고 풀어 쓴 글의 각 자리가 원문의 몇 번째 글자인지
  const positions = letters.flatMap((letter, index) => Array<number>(normalizeLetter(letter).length).fill(index))
  const keyword = normalizeText(query)
  const found = normalizeText(text).indexOf(keyword)
  const start = positions[found]
  const end = positions[found + keyword.length - 1] + 1
  return {
    before:
      start > SEARCH_LEADING_LENGTH
        ? `…${letters.slice(start - SEARCH_LEADING_LENGTH, start).join('')}`
        : letters.slice(0, start).join(''),
    match: letters.slice(start, end).join(''),
    after: letters.slice(end).join(''),
  }
}
