import { useState } from 'react'
import { toast } from '@/components/ui/toast'
import { ORIGINAL_SAVED_TITLE, SHARE_FAILURE_MESSAGE } from '@/constants/fileOutput'
import { IMAGE_LONG_SIDE, PRINT_IMAGE_LONG_SIDE } from '@/constants/limits'
import { captureImage, captureMonochromeView } from '@/engine/capture'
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

// 공유 창이 닫힐 때까지 기다리지 않는 것은 창이 열린 동안 화면이 처리 중에 묶이기 때문
function openShare(file: File) {
  shareFile(file).catch((error: unknown) => {
    console.error(error)
    toast.add({ type: 'error', ...SHARE_FAILURE_MESSAGE })
  })
}

function askToShare(file: File) {
  const toastId = toast.add({
    title: '공유할 이미지를 준비했어요',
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

// 누른 뒤 몇 초가 지나면 브라우저가 공유 창을 막기 때문. 이미지가 늦게 나오면 한 번 더 누르는 방식
function share(file: File) {
  if (navigator.userActivation.isActive) openShare(file)
  else askToShare(file)
}

// 내려받지 못하는 기기에서는 "파일에 저장"이 들어 있는 공유 창으로 대신하는 방식
function save(file: File, title: string) {
  if (!canDownloadFile()) {
    share(file)
    return
  }
  downloadFile(file)
  toast.add({ type: 'success', title, description: file.name })
}

export function useExport(drawing: DrawingDetail, runWork: RunWork, { hasMarks, unit }: MarkState) {
  const [isMarkIncluded, setIsMarkIncluded] = useState(true)

  const imageName = replaceExtension(drawing.name, 'png')
  const marks = hasMarks && isMarkIncluded ? { unit } : null

  const runWithImage = (range: CaptureRange, failureTitle: string, onReady: (image: File) => void) =>
    runWork({
      progressText: '이미지를 만드는 중이에요',
      failureTitle,
      run: async () =>
        onReady(new File([await captureImage(range, IMAGE_LONG_SIDE, marks)], imageName, { type: 'image/png' })),
    })

  const saveImage = (range: CaptureRange) =>
    runWithImage(range, '이미지를 저장하지 못했어요', (image) => save(image, '이미지를 저장했어요'))

  const shareImage = (range: CaptureRange) => runWithImage(range, SHARE_FAILURE_MESSAGE.title, share)

  const printDrawing = () =>
    runWork({
      progressText: '인쇄할 이미지를 만드는 중이에요',
      failureTitle: '인쇄하지 못했어요',
      run: async () => printImage(await captureMonochromeView(PRINT_IMAGE_LONG_SIDE, marks)),
    })

  return {
    saveImage,
    shareImage: canShareFile(imageName) ? shareImage : undefined,
    saveOriginal: () => save(getOriginalFile(drawing), ORIGINAL_SAVED_TITLE),
    shareOriginal: canShareFile(drawing.name) ? () => share(getOriginalFile(drawing)) : undefined,
    printDrawing,
    // 마크업이나 측정이 있을 때만 넣을지 고름
    markChoice: hasMarks ? { isIncluded: isMarkIncluded, setIsIncluded: setIsMarkIncluded } : null,
  }
}
