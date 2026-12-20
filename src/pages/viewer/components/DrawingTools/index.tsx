import { ExportIcon, MagnifyingGlassIcon, RulerIcon, StackIcon } from '@phosphor-icons/react'
import type { ImageActions } from '@/pages/viewer/useImageActions'
import type { Measure } from '@/pages/viewer/useMeasure'
import type { Panels } from '@/pages/viewer/usePanels'
import { ExportMenu } from '../ExportMenu'
import { MeasureMenu } from '../MeasureMenu'
import { ToolButton } from '../ToolButton'

type Props = {
  measure: Measure
  imageActions: ImageActions
  getPanelButtonProps: Panels['getButtonProps']
}

// 휴대폰의 아래 도구 막대
export function DrawingTools({ measure, imageActions, getPanelButtonProps }: Props) {
  return (
    <>
      <ToolButton Icon={StackIcon} label="레이어" {...getPanelButtonProps('layers')} />
      <MeasureMenu measure={measure} trigger={<ToolButton Icon={RulerIcon} label="측정" />} />
      <ToolButton Icon={MagnifyingGlassIcon} label="검색" {...getPanelButtonProps('search')} />
      <ExportMenu actions={imageActions} trigger={<ToolButton Icon={ExportIcon} label="내보내기" />} />
    </>
  )
}
