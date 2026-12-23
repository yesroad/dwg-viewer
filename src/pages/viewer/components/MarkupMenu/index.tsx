import { useId, type ReactElement } from 'react'
import { ArrowUpRightIcon, CircleIcon, CloudIcon, HighlighterIcon, SquareIcon, TextTIcon } from '@phosphor-icons/react'
import { Checkbox } from '@/components/common/Checkbox'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { ListRow } from '@/components/common/ListRow'
import { Sheet } from '@/components/common/Sheet'
import { MARKUP_LABEL } from '@/constants/markup'
import type { Markup } from '@/pages/viewer/hooks/useMarkup'
import { useMarkupMenu } from './useMarkupMenu'

type Props = { trigger: ReactElement; markup: Markup }

const KINDS = [
  { kind: 'cloud', Icon: CloudIcon },
  { kind: 'arrow', Icon: ArrowUpRightIcon },
  { kind: 'text', Icon: TextTIcon },
  { kind: 'rect', Icon: SquareIcon },
  { kind: 'circle', Icon: CircleIcon },
  { kind: 'highlight', Icon: HighlighterIcon },
] as const

export function MarkupMenu({ trigger, markup }: Props) {
  const shownId = useId()
  const { isOpen, setIsOpen, isClearing, setIsClearing, selectKind, askClear, handleClear } = useMarkupMenu(markup)

  const { count, isShown, show } = markup

  return (
    <>
      <Sheet title="마크업" trigger={trigger} isOpen={isOpen} onOpenChange={setIsOpen}>
        <div className="grid grid-cols-3 gap-2 px-gutter pb-2 dense:px-3 dense:pt-1">
          {KINDS.map(({ kind, Icon }) => (
            <button
              key={kind}
              type="button"
              className="flex min-h-18 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl bg-muted text-xs font-medium -outline-offset-2 transition-colors hover:bg-border active:bg-border dense:min-h-14 dense:rounded-lg"
              onClick={() => selectKind(kind)}
            >
              <Icon className="text-[22px] dense:text-[18px]" />
              {MARKUP_LABEL[kind]}
            </button>
          ))}
        </div>
        <div className="mt-1 border-t pt-1">
          <ListRow
            render={(props) => <label htmlFor={shownId} {...props} />}
            label={
              <>
                마크업 표시 <span className="ml-1 font-normal text-muted-foreground tabular-nums">{count}</span>
              </>
            }
            trailing={
              <Checkbox
                id={shownId}
                aria-label="마크업 표시"
                checked={isShown}
                onChange={(event) => show(event.target.checked)}
              />
            }
          />
          <ListRow
            label="모두 지우기"
            disabled={count === 0}
            className="disabled:cursor-default disabled:text-muted-foreground disabled:hover:bg-transparent"
            onClick={askClear}
          />
          <p className="px-gutter pt-1 pb-3 text-xs text-muted-foreground">
            원본 파일은 바뀌지 않아요. 마크업은 이 기기에만 저장돼요.
          </p>
        </div>
      </Sheet>
      <ConfirmDialog
        title="마크업을 모두 지울까요?"
        confirmLabel="모두 지우기"
        isOpen={isClearing}
        onOpenChange={setIsClearing}
        onConfirm={handleClear}
      >
        모형과 배치에 그린 마크업을 모두 지워요. 측정은 그대로예요. 지운 뒤에는 되돌릴 수 없어요.
      </ConfirmDialog>
    </>
  )
}
