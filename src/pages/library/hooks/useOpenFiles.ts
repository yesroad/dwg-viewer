import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from '@/components/ui/toast'
import { OPENABLE_FORMATS_TEXT } from '@/constants/fileFormat'
import { STORAGE_ERROR_MESSAGE } from '@/constants/storage'
import { useCreateDrawing, useRemoveDrawing, useUpdateDrawing } from '@/queries/drawing/mutations'
import { readDrawingFile } from '@/services/files'
import { StorageError } from '@/services/storageError'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { describeAddResult } from '@/utils/addResult'
import { isDrawingFile } from '@/utils/drawingFile'
import { getPathText } from '@/utils/folderTree'
import { toDrawingLink } from '../address'

type Options = {
  drawings: Drawing[]
  folders: Folder[]
  folderId: string | null
  onOpenFailure: (drawing: Drawing) => void
}

type OpenOptions = {
  // 다시 열기로 고른 파일이 대신할 도면
  replaced?: Drawing
  // 안드로이드 앱이 다른 앱에서 받은 파일인지
  isLaunched?: boolean
}

const UNSUPPORTED_MESSAGE = {
  title: '파일을 열 수 없어요',
  description: `${OPENABLE_FORMATS_TEXT} 파일만 열 수 있어요.`,
}

const UNREADABLE_MESSAGE = {
  title: '파일을 읽지 못했어요',
  description: '파일이 옮겨졌거나 아직 기기에 내려받지 않았을 수 있어요. 확인하고 다시 열어 주세요.',
}

export function useOpenFiles({ drawings, folders, folderId, onOpenFailure }: Options) {
  const navigate = useNavigate()
  const { mutateAsync: createDrawing } = useCreateDrawing()
  const { mutate: updateDrawing } = useUpdateDrawing()
  const { mutate: removeDrawing } = useRemoveDrawing()

  const [isAdding, setIsAdding] = useState(false)

  const isKnown = ({ hash }: Drawing) => drawings.some((drawing) => drawing.hash === hash)

  const addFile = async (file: File, targetId: string | null) =>
    createDrawing({ ...(await readDrawingFile(file)), folderId: targetId })

  // 큰 도면 여러 개를 한꺼번에 메모리에 올리지 않게 하나씩 읽고 저장
  async function* addEach(files: File[], targetId: string | null) {
    for (const file of files) yield addFile(file, targetId)
  }

  const openOne = async (file: File, targetId: string | null, { replaced, isLaunched }: OpenOptions) => {
    const drawing = await addFile(file, targetId)
    if (drawing.openFailure === 'unsupported') {
      onOpenFailure(drawing)
      return
    }
    if (replaced && replaced.hash !== drawing.hash) removeDrawing(replaced.hash)
    if (isKnown(drawing)) {
      updateDrawing({ hash: drawing.hash, openedAt: new Date().toISOString() })
      if (drawing.folderId !== targetId) {
        const description = `위치: ${getPathText(folders, drawing.folderId)}`
        toast.add({ title: '이미 목록에 있는 도면이에요', description })
      }
    }
    const { to, state } = toDrawingLink(drawing.hash, folderId)
    // 다른 앱에서 누른 도면은 뒤로 가면 목록이 아니라 그 앱으로 돌아가게 함
    void navigate(to, isLaunched ? { replace: true } : { state })
  }

  const addAll = async (files: File[], targetId: string | null) => {
    const drawingFiles = files.filter((file) => isDrawingFile(file.name))
    const added = new Map<string, Drawing>()
    for await (const drawing of addEach(drawingFiles, targetId)) added.set(drawing.hash, drawing)

    const opened = [...added.values()].filter((drawing) => drawing.openFailure !== 'unsupported')
    const existing = opened.filter(isKnown).length
    const result = describeAddResult({
      added: opened.length - existing,
      existing,
      failed: added.size - opened.length,
      skipped: files.length - drawingFiles.length,
    })
    toast.add({ type: opened.length === 0 ? 'error' : undefined, ...result })
  }

  const openFiles = async (files: File[], targetId: string | null, options: OpenOptions = {}) => {
    if (!files.some((file) => isDrawingFile(file.name))) {
      toast.add({ type: 'error', ...UNSUPPORTED_MESSAGE })
      return
    }
    setIsAdding(true)
    try {
      if (files.length === 1) await openOne(files[0], targetId, options)
      else await addAll(files, targetId)
    } catch (error) {
      const message = error instanceof StorageError ? STORAGE_ERROR_MESSAGE[error.reason] : UNREADABLE_MESSAGE
      toast.add({ type: 'error', ...message })
    } finally {
      setIsAdding(false)
    }
  }

  return { isAdding, openFiles }
}
