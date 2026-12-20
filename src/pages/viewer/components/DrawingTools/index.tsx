import { ExportIcon, MagnifyingGlassIcon, RulerIcon, StackIcon } from '@phosphor-icons/react'
import type { ImageActions } from '@/pages/viewer/useImageActions'
import type { Panels } from '@/pages/viewer/usePanels'
import { ExportMenu } from '../ExportMenu'
import { ToolButton } from '../ToolButton'

type Props = {
  imageActions: ImageActions
  getPanelButtonProps: Panels['getButtonProps']
  onMeasure: () => void
}

// 휴대폰의 아래 도구 막대
export function DrawingTools({ imageActions, getPanelButtonProps, onMeasure }: Props) {
  return (
    <>
      <ToolButton Icon={StackIcon} label="레이어" {...getPanelButtonProps('layers')} />
      <ToolButton Icon={RulerIcon} label="측정" onClick={onMeasure} />
      <ToolButton Icon={MagnifyingGlassIcon} label="검색" {...getPanelButtonProps('search')} />
      <ExportMenu actions={imageActions} trigger={<ToolButton Icon={ExportIcon} label="내보내기" />} />
    </>
  )
}
