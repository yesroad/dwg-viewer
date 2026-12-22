import { OPENABLE_FORMATS_TEXT } from '@/constants/fileFormat'

export type AddResult = { added: number; existing: number; failed: number; skipped: number }

// 토스트는 한 번에 하나만 떠서 여러 파일의 결과를 한 문장으로 모음
export function describeAddResult({ added, existing, failed, skipped }: AddResult) {
  const exceptions = [
    existing > 0 && added > 0 && `이미 있는 도면 ${existing}개는 그대로 뒀어요.`,
    failed > 0 && (added + existing > 0 ? `${failed}개는 열 수 없는 파일이에요.` : '목록에서 이유를 확인해 주세요.'),
    skipped > 0 && `${skipped}개는 ${OPENABLE_FORMATS_TEXT} 파일이 아니라서 뺐어요.`,
  ]
  const description = exceptions.filter(Boolean).join(' ')

  if (added > 0) return { title: `도면 ${added}개를 추가했어요`, description }
  if (existing > 0) return { title: `도면 ${existing}개가 이미 목록에 있어요`, description }
  return { title: '파일을 열 수 없어요', description }
}
