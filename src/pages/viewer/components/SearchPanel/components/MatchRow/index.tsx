import { useEffect, useRef } from 'react'
import { CaretRightIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import type { TextMatch } from '@/engine/textSearch'
import { splitByMatch } from '@/utils/searchText'

type Props = {
  match: TextMatch
  query: string
  layoutName?: string
  isCurrent: boolean
  isDisabled: boolean
  onSelect: () => void
}

const KIND_LABELS: Record<TextMatch['kind'], string> = {
  text: '문자',
  mtext: '문자',
  attribute: '블록',
  block: '블록',
  dimension: '치수',
  leader: '지시선',
  table: '표',
}

export function MatchRow({ match, query, layoutName, isCurrent, isDisabled, onSelect }: Props) {
  const rowRef = useRef<HTMLButtonElement>(null)
  const { before, match: matched, after } = splitByMatch(match.text, query)

  useEffect(() => {
    if (isCurrent) rowRef.current?.scrollIntoView({ block: 'nearest' })
  }, [isCurrent])

  return (
    <ListRow
      ref={rowRef}
      title={match.text}
      label={
        <>
          {before}
          <mark className="bg-transparent text-primary">{matched}</mark>
          {after}
        </>
      }
      description={layoutName}
      trailing={
        <>
          <span className="shrink-0 text-sm text-muted-foreground dense:text-xs">{KIND_LABELS[match.kind]}</span>
          <CaretRightIcon className="shrink-0 text-[16px] text-muted-foreground dense:text-[14px]" />
        </>
      }
      aria-current={isCurrent}
      disabled={isDisabled}
      className="disabled:pointer-events-none disabled:opacity-50 aria-current:bg-muted"
      onClick={onSelect}
    />
  )
}
