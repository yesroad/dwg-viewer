import { Fragment } from 'react'
import { TermTip } from '@/components/common/TermTip'
import type { HelpTermId } from '@/types/help'

export type InfoRow = {
  term: string
  // 낯선 말이면 옆에 설명 버튼
  termId?: HelpTermId
  values: string[]
}

type Props = { rows: InfoRow[] }

export function InfoRows({ rows }: Props) {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 px-gutter">
      {rows.map(({ term, termId, values }) => (
        <Fragment key={term}>
          <dt className="flex items-center text-muted-foreground">
            {term}
            {termId && <TermTip termId={termId} />}
          </dt>
          {/* 줄이 바뀔 때 "프록시 객체 1" 같은 항목 하나가 둘로 나뉘지 않도록 항목마다 한 덩어리 */}
          <dd className="flex min-h-control min-w-0 flex-wrap content-center justify-end gap-x-1 py-2 text-right font-medium tabular-nums dense:py-1">
            {values.map((value, index) => (
              <span key={value} className="min-w-0 wrap-anywhere">
                {value}
                {index < values.length - 1 && ', '}
              </span>
            ))}
          </dd>
        </Fragment>
      ))}
    </dl>
  )
}
