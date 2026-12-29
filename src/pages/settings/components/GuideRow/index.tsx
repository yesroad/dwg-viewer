import type { ReactNode } from 'react'
import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { Sheet } from '@/components/common/Sheet'
import { useGuideRow } from './useGuideRow'

type Props = {
  title: string
  description: string
  steps: string[]
  // 앱이 바로 해 줄 수 있을 때 하고 true를 돌려주는 함수. 이때는 순서를 알리지 않음
  runDirectly?: () => boolean
  // 순서 아래에 두는 버튼
  children?: ReactNode
}

// 앱이 대신 해 줄 수 없는 일의 순서를 알리는 행
export function GuideRow({ title, description, steps, runDirectly, children }: Props) {
  const { isOpen, handleOpenChange } = useGuideRow(runDirectly)

  return (
    <Sheet
      title={title}
      wideAs="window"
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      trigger={<ListRow label={title} description={description} trailing={<RowCaret />} />}
    >
      <ol className="list-decimal space-y-2 py-2 pr-gutter pl-[calc(var(--spacing-gutter)+1.25em)] dense:py-3">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {children}
    </Sheet>
  )
}
