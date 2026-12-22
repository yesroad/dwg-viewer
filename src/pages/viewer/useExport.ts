import { useState } from 'react'
import { toast } from '@/components/ui/toast'
import { ORIGINAL_SAVED_TITLE, SHARE_FAILURE_MESSAGE } from '@/constants/fileOutput'
import { IMAGE_LONG_SIDE, PRINT_IMAGE_LONG_SIDE } from '@/constants/limits'
import { captureImage, captureMonochromeView } from '@/engine/capture'
import { exportPdf } from '@/engine/pdfExport'
import { canDownloadFile, downloadFile, getOriginalFile } from '@/services/files'
import { printImage } from '@/services/print'
import { canShareFile, shareFile } from '@/services/share'
import type { DrawingDetail } from '@/types/drawing'
import type { CaptureRange } from '@/types/engine'
import type { LengthUnit } from '@/types/measure'
import { replaceExtension } from '@/utils/fileName'
import type { RunWork } from './useWork'

export type ExportActions = ReturnType<typeof useExport>

type MarkState = {
  // 지금 도면에 마크업이나 측정이 있는지
  hasMarks: boolean
  // 측정값을 적을 단위
  unit: LengthUnit
}

// 알림 문구에 들어가는 파일의 이름. 받침에 따라 조사가 달라 함께 적음
type FileKind = '이미지를' | 'PDF를' | '파일을'

// 공유 창이 닫힐 때까지 기다리지 않는 것은 창이 열린 동안 화면이 처리 중에 묶이기 때문
function openShare(file: File) {
  shareFile(file).catch((error: unknown) => {
    console.error(error)
    toast.add({ type: 'error', ...SHARE_FAILURE_MESSAGE })
  })
}

function askToShare(file: File, kind: FileKind) {
  const toastId = toast.add({
    title: `공유할 ${kind} 준비했어요`,
    timeout: 0,
    actionProps: {
      children: '공유',
      onClick: () => {
        toast.close(toastId)
        openShare(file)
      },
    },
  })
}

// 누른 뒤 몇 초가 지나면 브라우저가 공유 창을 막기 때문. 파일이 늦게 나오면 한 번 더 누르는 방식
function share(file: File, kind: FileKind) {
  if (navigator.userActivation.isActive) openShare(file)
  else askToShare(file, kind)
}

// 내려받지 못하는 기기에서는 "파일에 저장"이 들어 있는 공유 창으로 대신하는 방식
function save(file: File, kind: FileKind, title: string) {
  if (!canDownloadFile()) {
    share(file, kind)
    return
  }
  downloadFile(file)
  toast.add({ type: 'success', title, description: file.name })
}

export function useExport(drawing: DrawingDetail, runWork: RunWork, { hasMarks, unit }: MarkState) {
  const [isMarkIncluded, setIsMarkIncluded] = useState(true)

  const marks = hasMarks && isMarkIncluded ? { unit } : null

  // 범위에 맞춰 파일을 만들어 저장하거나 공유. 만드는 동안은 화면을 처리 중으로 둠
  const makeOutput = (kind: FileKind, fileName: string, make: (range: CaptureRange) => Promise<Blob>) => {
    const run = (range: CaptureRange, failureTitle: string, onReady: (file: File) => void) =>
      runWork({
        progressText: `${kind} 만드는 중이에요`,
        failureTitle,
        run: async () => {
          const blob = await make(range)
          onReady(new File([blob], fileName, { type: blob.type }))
        },
      })
    return {
      save: (range: CaptureRange) =>
        run(range, `${kind} 저장하지 못했어요`, (file) => save(file, kind, `${kind} 저장했어요`)),
      share: canShareFile(fileName)
        ? (range: CaptureRange) => run(range, SHARE_FAILURE_MESSAGE.title, (file) => share(file, kind))
        : undefined,
    }
  }

  const image = makeOutput('이미지를', replaceExtension(drawing.name, 'png'), (range) =>
    captureImage(range, IMAGE_LONG_SIDE, marks),
  )
  const pdf = makeOutput('PDF를', replaceExtension(drawing.name, 'pdf'), (range) =>
    exportPdf(range, drawing.name, marks),
  )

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
    saveOriginal: () => save(getOriginalFile(drawing), '파일을', ORIGINAL_SAVED_TITLE),
    shareOriginal: canShareFile(drawing.name) ? () => share(getOriginalFile(drawing), '파일을') : undefined,
    printDrawing,
    // 마크업이나 측정이 있을 때만 넣을지 고름
    markChoice: hasMarks ? { isIncluded: isMarkIncluded, setIsIncluded: setIsMarkIncluded } : null,
  }
}
