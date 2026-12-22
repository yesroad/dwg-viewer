import { Kbd } from '@/components/common/Kbd'
import { SearchField } from '@/components/common/SearchField'
import { StateMessage } from '@/components/common/StateMessage'
import type { TextSearch } from '@/pages/viewer/useTextSearch'
import { MatchRow } from './components/MatchRow'
import { useSearchPanel } from './useSearchPanel'

type Props = {
  textSearch: TextSearch
  isCommandRunning: boolean
  onClose: () => void
}

export function SearchPanel({ textSearch, isCommandRunning, onClose }: Props) {
  const { panelRef, inputRef, totalCount, shownMatches, currentIndex, ...actions } = useSearchPanel({
    textSearch,
    isCommandRunning,
    onClose,
  })
  const { text } = textSearch.query
  const hasText = text.trim() !== ''

  return (
    <search ref={panelRef} className="flex min-h-0 flex-1 flex-col">
      <form onSubmit={actions.handleSubmit}>
        <SearchField
          ref={inputRef}
          label="도면 안의 문자 검색"
          value={text}
          enterKeyHint="search"
          autoComplete="off"
          onChange={textSearch.changeText}
          className="mx-gutter my-1 dense:mx-3 dense:mt-3"
        />
      </form>
      {hasText && (
        <div className="flex h-control shrink-0 items-center justify-between px-gutter text-xs text-muted-foreground">
          <output className="tabular-nums">
            검색 결과 {totalCount.toLocaleString('ko-KR')}개{currentIndex >= 0 && ` 중 ${currentIndex + 1}번째`}
          </output>
          {totalCount > 0 && (
            <span className="flex items-center gap-1 max-lg:hidden">
              <Kbd>Enter</Kbd> 다음 결과
            </span>
          )}
        </div>
      )}
      {/* 결과의 개수에 따라 휴대폰의 시트가 줄어들면 검색 칸이 화면 키보드 뒤로 내려가므로 높이를 고정 */}
      <div className="min-h-0 shrink grow basis-[70dvh] overflow-y-auto lg:basis-0">
        {/* 결과가 수백 개여도 글자를 칠 때 끊기지 않도록, 화면 밖의 행은 그리지 않음 */}
        <ul>
          {shownMatches.map((match, index) => (
            <li
              key={match.textEntityId}
              className="[contain-intrinsic-size:auto_var(--spacing-row)] [content-visibility:auto]"
            >
              <MatchRow
                match={match}
                query={text}
                layoutName={actions.getLayoutName(match)}
                isCurrent={index === currentIndex}
                isDisabled={actions.isBlocked(match)}
                onSelect={() => actions.selectMatch(match)}
              />
            </li>
          ))}
        </ul>
        {totalCount > shownMatches.length && (
          <p className="px-gutter py-3 text-xs text-muted-foreground">
            앞의 {shownMatches.length}개만 보여요. 글자를 더 넣으면 결과가 줄어요.
          </p>
        )}
        {!hasText && (
          <StateMessage
            title="찾을 문자를 입력해 주세요"
            description="실명이나 도면 번호처럼 도면에 적힌 글자를 찾아요. 띄어쓰기는 구분하지 않아요."
            className="py-12"
          />
        )}
        {hasText && totalCount === 0 && (
          <StateMessage
            title="검색 결과가 없어요"
            description="꺼진 레이어의 문자와 선으로 그린 글자는 찾지 않아요."
            className="py-12"
          />
        )}
      </div>
    </search>
  )
}
