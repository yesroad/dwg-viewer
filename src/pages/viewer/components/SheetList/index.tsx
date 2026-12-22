import { Button } from '@/components/ui/button'
import type { Sheet } from '@/types/export'

type Props = {
  sheets: Sheet[]
  selected: number[]
  onChange: (selected: number[]) => void
}

// 도곽별로 내보낼 장을 고르는 목록
export function SheetList({ sheets, selected, onChange }: Props) {
  if (sheets.length === 0) {
    return (
      <output className="block px-gutter pb-2 text-sm text-muted-foreground">
        도곽을 찾지 못했어요. 닫힌 폴리선으로 그린 도곽만 장마다 나눌 수 있어요. 현재 화면으로 저장해 주세요.
      </output>
    )
  }

  const isAllSelected = selected.length === sheets.length
  const toggle = (number: number) =>
    onChange(
      selected.includes(number)
        ? selected.filter((item) => item !== number)
        : [...selected, number].toSorted((a, b) => a - b),
    )

  return (
    <div className="px-gutter pb-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {sheets.length}장 중 {selected.length}장
        </p>
        <Button
          variant="link"
          size="sm"
          className="px-0"
          onClick={() => onChange(isAllSelected ? [] : sheets.map(({ number }) => number))}
        >
          {isAllSelected ? '모두 해제' : '모두 선택'}
        </Button>
      </div>
      <fieldset aria-label="내보낼 장" className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
        {sheets.map(({ number }) => (
          <button
            key={number}
            type="button"
            aria-pressed={selected.includes(number)}
            aria-label={`${number}번째 장`}
            className="h-11 min-w-11 cursor-pointer rounded-lg bg-muted px-2 text-sm font-medium text-muted-foreground tabular-nums aria-pressed:bg-primary aria-pressed:text-primary-foreground dense:h-9 dense:min-w-10"
            onClick={() => toggle(number)}
          >
            {number}
          </button>
        ))}
      </fieldset>
      <p className="mt-1.5 text-xs text-muted-foreground">번호는 위 줄부터 왼쪽에서 오른쪽 순서예요.</p>
    </div>
  )
}
