import { Kbd } from '@/components/common/Kbd'
import { SearchField } from '@/components/common/SearchField'
import { StateMessage } from '@/components/common/StateMessage'
import { MatchRow } from './components/MatchRow'
import { useSearchPanel, type SearchResults } from './useSearchPanel'

type Props<T> = SearchResults<T> & {
  label: string
  text: string
  onTextChange: (text: string) => void
  // 글자를 넣기 전에 무엇을 찾는지 알리는 글
  guideText: string
  emptyMessage: { title: string; description?: string }
  // 아직 다 찾지 못했을 때 어디까지 찾았는지
  progressText?: string
}

export function SearchPanel<T>({
  label,
  text,
  onTextChange,
  guideText,
  emptyMessage,
  progressText,
  ...results
}: Props<T>) {
  const { panelRef, inputRef, totalCount, rows, currentIndex, select, handleSubmit } = useSearchPanel(results)
  const hasText = text.trim() !== ''

  return (
    <search ref={panelRef} className="flex min-h-0 flex-1 flex-col">
      <form onSubmit={handleSubmit}>
        <SearchField
          ref={inputRef}
          label={label}
          value={text}
          enterKeyHint="search"
          autoComplete="off"
          onChange={onTextChange}
          className="mx-gutter my-1 dense:mx-3 dense:mt-3"
        />
      </form>
      {hasText && (
        <div className="flex h-control shrink-0 items-center justify-between px-gutter text-xs text-muted-foreground">
          <output className="tabular-nums">
            검색 결과 {totalCount.toLocaleString('ko-KR')}개{currentIndex >= 0 && ` 중 ${currentIndex + 1}번째`}
          </output>
          {progressText && <span className="tabular-nums">{progressText}</span>}
          {!progressText && totalCount > 0 && (
            <span className="flex items-center gap-1 max-lg:hidden pointer-coarse:hidden">
              <Kbd>Enter</Kbd> 다음 결과
            </span>
          )}
        </div>
      )}
      {/* 결과의 개수에 따라 휴대폰의 시트가 줄어들면 검색 칸이 화면 키보드 뒤로 내려가므로 높이를 고정 */}
      <div className="min-h-0 shrink grow basis-[70dvh] overflow-y-auto lg:basis-0">
        {/* 결과가 수백 개여도 글자를 칠 때 끊기지 않도록, 화면 밖의 행은 그리지 않음 */}
        <ul>
          {rows.map((row, index) => (
            <li key={row.id} className="[contain-intrinsic-size:auto_var(--spacing-row)] [content-visibility:auto]">
              <MatchRow row={row} query={text} isCurrent={index === currentIndex} onSelect={() => select(index)} />
            </li>
          ))}
        </ul>
        {totalCount > rows.length && (
          <p className="px-gutter py-3 text-xs text-muted-foreground">
            앞의 {rows.length}개만 보여요. 글자를 더 넣으면 결과가 줄어요.
          </p>
        )}
        {!hasText && <StateMessage title="찾을 문자를 입력해 주세요" description={guideText} className="py-12" />}
        {hasText && totalCount === 0 && <StateMessage {...emptyMessage} className="py-12" />}
      </div>
    </search>
  )
}
