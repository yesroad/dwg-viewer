import { useState } from 'react'
import type { ExportActions } from '@/pages/viewer/hooks/useExport'
import type { CaptureRange } from '@/types/engine'
import type { Sheet } from '@/types/export'

export type ExportRange = CaptureRange | 'sheets'

type Run<T> = ((target: T) => unknown) | undefined

export function useExportMenu(actions: ExportActions) {
  const [isOpen, setIsOpen] = useState(false)
  const [range, setRange] = useState<ExportRange>('drawing')
  const [sheets, setSheets] = useState<Sheet[]>([])
  const [selected, setSelected] = useState<number[]>([])

  const sheetActions = actions.sheets
  // 배치로 옮기면 도곽별이 없어져 전체로 봄
  const currentRange = range === 'sheets' && !sheetActions ? 'drawing' : range
  const isSheets = currentRange === 'sheets'
  const chosenSheets = sheets.filter(({ number }) => selected.includes(number))
  // 이미지는 장마다 한 파일이라 많이 고르면 한 번에 공유하지 못함. PDF는 몇 장이든 한 파일
  const imageShareLimit = isSheets ? sheetActions?.imageShareLimit : undefined
  const isOverShareLimit = imageShareLimit !== undefined && chosenSheets.length > imageShareLimit

  // 도곽은 도곽별을 고르거나 도곽별로 다시 열 때 찾음. 그사이 다른 도면을 열거나 레이어를 껐을 수 있음. 처음에는 모든 장을 고름
  const findSheets = () => {
    const found = sheetActions?.list() ?? []
    if (JSON.stringify(found) === JSON.stringify(sheets)) return
    setSheets(found)
    setSelected(found.map(({ number }) => number))
  }

  const changeRange = (next: ExportRange) => {
    if (next === 'sheets') findSheets()
    setRange(next)
  }

  const changeOpen = (next: boolean) => {
    if (next && isSheets) findSheets()
    setIsOpen(next)
  }

  const closeAnd = (action: () => unknown) => () => {
    setIsOpen(false)
    action()
  }

  // 도곽별이면 고른 장으로, 아니면 범위로
  const runFor = (forSheets: Run<Sheet[]>, forRange: Run<CaptureRange>) =>
    closeAnd(() => (currentRange === 'sheets' ? forSheets?.(chosenSheets) : forRange?.(currentRange)))
  // 이 기기에서 공유할 수 없는 파일이면 undefined
  const shareFor = (forSheets: Run<Sheet[]>, forRange: Run<CaptureRange>) =>
    (isSheets ? forSheets : forRange) && runFor(forSheets, forRange)

  return {
    isOpen,
    changeOpen,
    currentRange,
    changeRange,
    isSheets,
    sheets,
    selected,
    setSelected,
    isEmpty: isSheets && chosenSheets.length === 0,
    closeAnd,
    image: {
      save: runFor(sheetActions?.saveImages, actions.saveImage),
      share: shareFor(sheetActions?.shareImages, actions.shareImage),
      exceededShareLimit: isOverShareLimit ? imageShareLimit : undefined,
    },
    pdf: {
      save: runFor(sheetActions?.savePdf, actions.savePdf),
      share: shareFor(sheetActions?.sharePdf, actions.sharePdf),
    },
  }
}
