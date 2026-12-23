import type { Drawing } from '@/types/drawing'
import { describeFormat } from '@/utils/dwgFormat'
import { formatFileSize } from '@/utils/format'
import { InfoRows } from './components/InfoRows'
import { useInfoPanel } from './useInfoPanel'

type Props = { drawing: Drawing }

export function InfoPanel({ drawing }: Props) {
  const { unit, differences } = useInfoPanel()

  const { name, description } = describeFormat(drawing.version)

  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-2">
      <div className="px-gutter pb-2 dense:pt-3">
        <p className="text-3xl leading-tight font-bold tracking-tight tabular-nums">{name}</p>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">{description}</p>
      </div>
      <InfoRows
        rows={[
          { term: '파일 크기', values: [formatFileSize(drawing.size)] },
          { term: '도면에 적힌 단위', values: [unit] },
        ]}
      />
      <h3 className="px-gutter pt-5 pb-1 text-xs font-semibold text-muted-foreground dense:pt-4">
        원본과 다르게 보이는 것
      </h3>
      {differences.length > 0 ? (
        <InfoRows rows={differences} />
      ) : (
        <p className="px-gutter py-2">다르게 보이는 것을 찾지 못했어요.</p>
      )}
    </div>
  )
}
