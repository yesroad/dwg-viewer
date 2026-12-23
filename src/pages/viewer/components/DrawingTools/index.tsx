import { ExportIcon, MagnifyingGlassIcon, PencilSimpleLineIcon, RulerIcon, StackIcon } from '@phosphor-icons/react'
import type { ExportActions } from '@/pages/viewer/hooks/useExport'
import type { Markup } from '@/pages/viewer/hooks/useMarkup'
import type { Measure } from '@/pages/viewer/hooks/useMeasure'
import type { Panels } from '@/pages/viewer/hooks/usePanels'
import type { Drawing } from '@/types/drawing'
import { ExportMenu } from '../ExportMenu'
import { MarkupMenu } from '../MarkupMenu'
import { MeasureMenu } from '../MeasureMenu'
import { ToolButton } from '../ToolButton'

type Props = {
  measure: Measure
  markup: Markup
  drawing: Drawing
  exportActions: ExportActions
  getPanelButtonProps: Panels['getButtonProps']
}

// 휴대폰의 아래 도구 막대
export function DrawingTools({ measure, markup, drawing, exportActions, getPanelButtonProps }: Props) {
  return (
    <>
      <ToolButton Icon={StackIcon} label="레이어" {...getPanelButtonProps('layers')} />
      <MeasureMenu measure={measure} trigger={<ToolButton Icon={RulerIcon} label="측정" />} />
      <MarkupMenu markup={markup} trigger={<ToolButton Icon={PencilSimpleLineIcon} label="마크업" />} />
      <ToolButton Icon={MagnifyingGlassIcon} label="검색" {...getPanelButtonProps('search')} />
      <ExportMenu
        drawing={drawing}
        actions={exportActions}
        trigger={<ToolButton Icon={ExportIcon} label="내보내기" />}
      />
    </>
  )
}
