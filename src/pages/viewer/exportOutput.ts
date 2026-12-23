import { toast } from '@/components/ui/toast'
import { SHARE_FAILURE_MESSAGE } from '@/constants/fileOutput'
import { canDownloadFile, downloadFile } from '@/services/files'
import { shareFiles } from '@/services/share'
import type { RunWork } from './hooks/useWork'

// 알림 문구에 들어가는 파일의 이름. 받침에 따라 조사가 달라 함께 적음
export type FileKind = '이미지를' | 'PDF를' | '파일을'

// 공유 창이 닫힐 때까지 기다리지 않는 것은 창이 열린 동안 화면이 처리 중에 묶이기 때문
function openShare(files: File[]) {
  shareFiles(files).catch((error: unknown) => {
    console.error(error)
    toast.add({ type: 'error', ...SHARE_FAILURE_MESSAGE })
  })
}

function askToShare(files: File[], kind: FileKind) {
  const toastId = toast.add({
    title: `공유할 ${kind} 준비했어요`,
    timeout: 0,
    actionProps: {
      children: '공유',
      onClick: () => {
        toast.close(toastId)
        openShare(files)
      },
    },
  })
}

// 누른 뒤 몇 초가 지나면 브라우저가 공유 창을 막기 때문. 파일이 늦게 나오면 한 번 더 누르는 방식
export function share(files: File[], kind: FileKind) {
  if (navigator.userActivation.isActive) openShare(files)
  else askToShare(files, kind)
}

// 내려받지 못하는 기기에서는 "파일에 저장"이 들어 있는 공유 창으로 대신하는 방식. 여러 파일은 공유 창에 그대로 넘김
export async function save(files: File[], kind: FileKind, title: string, pack: (files: File[]) => Promise<File>) {
  if (!canDownloadFile()) {
    share(files, kind)
    return
  }
  const file = files.length === 1 ? files[0] : await pack(files)
  downloadFile(file)
  toast.add({ type: 'success', title, description: file.name })
}

type Output<T> = {
  kind: FileKind
  isShareable: boolean
  make: (target: T) => Promise<File[]>
  // 여러 파일을 내려받을 때 하나로 묶는 방법
  pack?: (files: File[]) => Promise<File>
}

const takeFirst = async ([file]: File[]) => file

// 파일을 만들어 저장하거나 공유. 만드는 동안은 화면을 처리 중으로 둠
export function makeOutput<T>(runWork: RunWork, { kind, isShareable, make, pack = takeFirst }: Output<T>) {
  const run = (target: T, failureTitle: string, onReady: (files: File[]) => unknown) =>
    runWork({
      progressText: `${kind} 만드는 중이에요`,
      failureTitle,
      run: async () => {
        await onReady(await make(target))
      },
    })
  return {
    save: (target: T) =>
      run(target, `${kind} 저장하지 못했어요`, (files) => save(files, kind, `${kind} 저장했어요`, pack)),
    share: isShareable
      ? (target: T) => run(target, SHARE_FAILURE_MESSAGE.title, (files) => share(files, kind))
      : undefined,
  }
}
