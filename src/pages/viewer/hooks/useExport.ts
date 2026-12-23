import { useState } from 'react'
import { ORIGINAL_SAVED_TITLE } from '@/constants/fileOutput'
import { IMAGE_LONG_SIDE, PRINT_IMAGE_LONG_SIDE } from '@/constants/limits'
import { useEngineState } from '@/hooks/useEngineState'
import { captureImage, captureMonochromeView } from '@/engine/capture'
import { exportPdf } from '@/engine/pdfExport'
import { captureSheetImages, listSheets, renderSheetsPdf } from '@/engine/sheets'
import { layoutState } from '@/engine/status'
import { splitSheetPages } from '@/services/export/sheetPdf'
import { zipFiles } from '@/services/export/zip'
import { getOriginalFile } from '@/services/files'
import { printImage } from '@/services/print'
import { canShareFile, getShareLimit } from '@/services/share'
import type { DrawingDetail } from '@/types/drawing'
import type { CaptureRange } from '@/types/engine'
import type { Sheet } from '@/types/export'
import type { LengthUnit } from '@/types/measure'
import { getSheetFileName, replaceExtension } from '@/utils/fileName'
import { makeOutput, save, share } from '../exportOutput'
import type { RunWork } from './useWork'

export type ExportActions = ReturnType<typeof useExport>

type MarkState = {
  // 지금 도면에 마크업이나 측정이 있는지
  hasMarks: boolean
  // 측정값을 적을 단위
  unit: LengthUnit
}

const toFile = (blob: Blob, name: string) => new File([blob], name, { type: blob.type })

export function useExport(drawing: DrawingDetail, runWork: RunWork, { hasMarks, unit }: MarkState) {
  const { layouts, activeId } = useEngineState(layoutState)
  const [isMarkIncluded, setIsMarkIncluded] = useState(true)

  const marks = hasMarks && isMarkIncluded ? { unit } : null
  const imageName = replaceExtension(drawing.name, 'png')
  const pdfName = replaceExtension(drawing.name, 'pdf')
  // 도곽별은 모형에서만. 배치는 용지가 한 장
  const isModelActive = layouts.some((layout) => layout.isModel && layout.id === activeId)

  const image = makeOutput(runWork, {
    kind: '이미지를',
    isShareable: canShareFile(imageName),
    make: async (range: CaptureRange) => [toFile(await captureImage(range, IMAGE_LONG_SIDE, marks), imageName)],
  })
  const pdf = makeOutput(runWork, {
    kind: 'PDF를',
    isShareable: canShareFile(pdfName),
    make: async (range: CaptureRange) => [toFile(await exportPdf(range, drawing.name, marks), pdfName)],
  })
  // 여러 장의 이미지는 내려받을 때 ZIP 하나로 묶고, 공유할 때는 이미지 여러 개로 넘김
  const sheetImages = makeOutput(runWork, {
    kind: '이미지를',
    isShareable: canShareFile(imageName),
    make: async (sheets: Sheet[]) => {
      const images = await captureSheetImages(sheets, IMAGE_LONG_SIDE, marks)
      const lastNumber = Math.max(...sheets.map(({ number }) => number))
      return images.map((blob, i) => toFile(blob, getSheetFileName(drawing.name, sheets[i].number, lastNumber, 'png')))
    },
    pack: async (files) => toFile(await zipFiles(files), replaceExtension(drawing.name, 'zip')),
  })
  const sheetPdf = makeOutput(runWork, {
    kind: 'PDF를',
    isShareable: canShareFile(pdfName),
    make: async (sheets: Sheet[]) => {
      const { bytes, layout } = await renderSheetsPdf(sheets, drawing.name, marks)
      return [toFile(await splitSheetPages(bytes, layout, drawing.name), pdfName)]
    },
  })

  const printDrawing = () =>
    runWork({
      progressText: '인쇄할 이미지를 만드는 중이에요',
      failureTitle: '인쇄하지 못했어요',
      run: async () => printImage(await captureMonochromeView(PRINT_IMAGE_LONG_SIDE, marks)),
    })

  return {
    saveImage: image.save,
    shareImage: image.share,
    savePdf: pdf.save,
    sharePdf: pdf.share,
    sheets: isModelActive
      ? {
          list: listSheets,
          saveImages: sheetImages.save,
          shareImages: sheetImages.share,
          imageShareLimit: getShareLimit(),
          savePdf: sheetPdf.save,
          sharePdf: sheetPdf.share,
        }
      : null,
    saveOriginal: () => save([getOriginalFile(drawing)], '파일을', ORIGINAL_SAVED_TITLE, async ([file]) => file),
    shareOriginal: canShareFile(drawing.name) ? () => share([getOriginalFile(drawing)], '파일을') : undefined,
    printDrawing,
    // 마크업이나 측정이 있을 때만 넣을지 고름
    markChoice: hasMarks ? { isIncluded: isMarkIncluded, setIsIncluded: setIsMarkIncluded } : null,
  }
}
