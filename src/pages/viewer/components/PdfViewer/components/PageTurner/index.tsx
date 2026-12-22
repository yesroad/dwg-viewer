import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import { useEngineState } from '@/hooks/useEngineState'
import type { PdfPages } from '@/pdf/pages'

type Props = { pages: PdfPages; className?: string }

export function PageTurner({ pages, className }: Props) {
  const pageNumber = useEngineState(pages.pageNumber)

  return (
    <div className={cn('flex items-center', className)}>
      <Button
        variant="ghost"
        size="icon"
        aria-label="이전 쪽"
        title="이전 쪽 (PageUp)"
        disabled={pageNumber === 1}
        onClick={() => pages.turnTo(pageNumber - 1)}
      >
        <CaretLeftIcon />
      </Button>
      <output className="min-w-20 text-center text-sm whitespace-nowrap text-muted-foreground tabular-nums">
        <span className="font-semibold text-foreground">{pageNumber}</span> / {pages.pageCount}쪽
      </output>
      <Button
        variant="ghost"
        size="icon"
        aria-label="다음 쪽"
        title="다음 쪽 (PageDown)"
        disabled={pageNumber === pages.pageCount}
        onClick={() => pages.turnTo(pageNumber + 1)}
      >
        <CaretRightIcon />
      </Button>
    </div>
  )
}
