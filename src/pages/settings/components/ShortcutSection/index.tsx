import { Kbd } from '@/components/common/Kbd'
import { ListRow } from '@/components/common/ListRow'
import { IS_PDF_VIEW_ON } from '@/constants/fileFormat'
import { CTRL_KEY } from '@/constants/shortcut'
import { SectionTitle } from '../SectionTitle'

const SHORTCUTS = [
  { label: '전체 보기', keys: ['F'] },
  { label: '레이어', keys: ['L'] },
  { label: '측정', keys: ['M'] },
  { label: '문자 검색', keys: [CTRL_KEY, 'F'] },
  { label: '인쇄', keys: [CTRL_KEY, 'P'] },
  { label: '측정, 마크업 완료', keys: ['Enter'] },
  { label: '측정, 마크업 취소, 도면만 보기 끝내기', keys: ['Esc'] },
  ...(IS_PDF_VIEW_ON ? [{ label: 'PDF 쪽 넘기기', keys: ['PageUp', 'PageDown'] }] : []),
]

export function ShortcutSection() {
  return (
    <section className="pointer-coarse:hidden">
      <SectionTitle className="pt-2 dense:pt-2">단축키</SectionTitle>
      {SHORTCUTS.map(({ label, keys }) => (
        <ListRow
          key={label}
          isStatic
          label={label}
          trailing={
            <span className="flex shrink-0 gap-1">
              {keys.map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
            </span>
          }
        />
      ))}
    </section>
  )
}
