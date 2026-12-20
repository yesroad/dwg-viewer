import { toast } from '@/components/ui/toast'
import { PRINT_IMAGE_LONG_SIDE, SHARE_IMAGE_LONG_SIDE } from '@/constants/limits'
import { downloadFile } from '@/services/files'
import { printImage } from '@/services/print'
import { canShareFile, shareFile } from '@/services/share'
import { showError, type RunWork } from './useWork'

const SHARE_FAIL_TITLE = '공유하지 못했어요'

// 공유 창이 닫힐 때까지 기다리지 않는 것은 창이 열린 동안 화면이 처리 중에 묶이기 때문
function openShareSheet(file: File) {
  shareFile(file).catch((error: unknown) => showError(SHARE_FAIL_TITLE, error))
}

export function useImageActions(fileName: string, runWork: RunWork) {
  const createImageFile = async (longSide: number): Promise<File> => {
    const { captureView } = await import('@/engine/capture')
    const name = fileName.replace(/\.[^.]+$/, '')
    return new File([await captureView(longSide)], `${name}.png`, { type: 'image/png' })
  }

  const saveImage = (longSide: number) =>
    runWork('PNG를 저장하지 못했어요', async () => {
      const file = await createImageFile(longSide)
      downloadFile(file)
      toast.add({
        type: 'success',
        title: 'PNG를 저장했어요',
        description: `긴 변 ${longSide.toLocaleString()} px, ${(file.size / 1024 / 1024).toFixed(1)} MB`,
      })
    })

  const shareImage = () =>
    runWork(SHARE_FAIL_TITLE, async () => {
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
    })

  const printDrawing = () =>
    runWork('인쇄하지 못했어요', async () => {
      const { captureMonochromeView } = await import('@/engine/capture')
      await printImage(await captureMonochromeView(PRINT_IMAGE_LONG_SIDE))
    })

  return { saveImage, shareImage, printDrawing }
}
