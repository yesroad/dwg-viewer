import { toast } from '@/components/ui/toast'
import { IMAGE_LONG_SIDE, PRINT_IMAGE_LONG_SIDE, SHARE_IMAGE_LONG_SIDE } from '@/constants/limits'
import { captureMonochromeView, captureView } from '@/engine/capture'
import { downloadFile } from '@/services/files'
import { printImage } from '@/services/print'
import { canShareFile, shareFile } from '@/services/share'
import { showFailure, type RunWork } from './useWork'

export type ImageActions = ReturnType<typeof useImageActions>

const IMAGE_PROGRESS_TEXT = '이미지를 만드는 중이에요'
const SHARE_FAILURE_TITLE = '공유하지 못했어요'

// 공유 창이 닫힐 때까지 기다리지 않는 것은 창이 열린 동안 화면이 처리 중에 묶이기 때문
function openShareSheet(file: File) {
  shareFile(file).catch((error: unknown) => showFailure(SHARE_FAILURE_TITLE, error))
}

export function useImageActions(drawingName: string, runWork: RunWork) {
  const createImageFile = async (longSide: number): Promise<File> => {
    const name = drawingName.replace(/\.[^.]+$/, '')
    return new File([await captureView(longSide)], `${name}.png`, { type: 'image/png' })
  }

  const saveImage = () =>
    runWork({
      progressText: IMAGE_PROGRESS_TEXT,
      failureTitle: 'PNG를 저장하지 못했어요',
      run: async () => {
        const file = await createImageFile(IMAGE_LONG_SIDE)
        downloadFile(file)
        toast.add({ type: 'success', title: 'PNG를 저장했어요', description: file.name })
      },
    })

  const shareImage = () =>
    runWork({
      progressText: IMAGE_PROGRESS_TEXT,
      failureTitle: SHARE_FAILURE_TITLE,
      run: async () => {
        const file = await createImageFile(SHARE_IMAGE_LONG_SIDE)
        if (!canShareFile(file)) {
          downloadFile(file)
          toast.add({ type: 'info', title: '공유 창이 없는 브라우저라 파일로 저장했어요' })
          return
        }
        if (navigator.userActivation.isActive) {
          openShareSheet(file)
          return
        }
        // 누른 뒤 몇 초가 지나면 브라우저가 공유 창을 막기 때문. 이미지가 늦게 나오면 한 번 더 누르는 방식
        const toastId = toast.add({
          title: '공유할 이미지를 준비했어요',
          timeout: 0,
          actionProps: {
            children: '공유',
            onClick: () => {
              toast.close(toastId)
              openShareSheet(file)
            },
          },
        })
      },
    })

  const printDrawing = () =>
    runWork({
      progressText: '인쇄할 이미지를 만드는 중이에요',
      failureTitle: '인쇄하지 못했어요',
      run: async () => printImage(await captureMonochromeView(PRINT_IMAGE_LONG_SIDE)),
    })

  return { saveImage, shareImage, printDrawing }
}
