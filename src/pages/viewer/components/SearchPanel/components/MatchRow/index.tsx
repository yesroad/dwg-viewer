import { useEffect, useRef } from 'react'
import { CaretRightIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import type { SearchRow } from '@/pages/viewer/components/SearchPanel/useSearchPanel'
import { splitByMatch } from '@/utils/searchText'

type Props = {
  row: SearchRow
  query: string
  isCurrent: boolean
  onSelect: () => void
}

export function MatchRow({ row: { text, tag, description, isDisabled }, query, isCurrent, onSelect }: Props) {
  const rowRef = useRef<HTMLButtonElement>(null)
  const { before, match, after } = splitByMatch(text, query)

  useEffect(() => {
    if (isCurrent) rowRef.current?.scrollIntoView({ block: 'nearest' })
  }, [isCurrent])

  return (
    <ListRow
      ref={rowRef}
      title={text}
      label={
        <>
          {before}
          <mark className="bg-transparent text-primary">{match}</mark>
          {after}
        </>
      }
      description={description}
      trailing={
        <>
          <span className="shrink-0 text-sm text-muted-foreground tabular-nums dense:text-xs">{tag}</span>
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
