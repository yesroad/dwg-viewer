import { useRef, type ChangeEvent } from 'react'
import { MEDIA } from '@/constants/media'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { Drawing } from '@/types/drawing'
import { DRAWING_FILE_ACCEPT, TOUCH_FILE_ACCEPT } from '@/utils/drawingFile'

// 열지 못한 도면을 다시 추가할 때는 그 도면을 함께 넘겨, 고른 파일이 그 자리를 대신함
export function useFilePicker(onPick: (files: File[], replaced?: Drawing) => void) {
  const isTouch = useMediaQuery(MEDIA.touch)
  const inputRef = useRef<HTMLInputElement>(null)
  const replacedRef = useRef<Drawing>(undefined)

  const pickFiles = (replaced?: Drawing) => {
    replacedRef.current = replaced
    inputRef.current?.click()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])]
    // 같은 파일을 다시 골라도 change 이벤트가 나게 하는 초기화
    event.target.value = ''
    onPick(files, replacedRef.current)
  }

  return { inputRef, accept: isTouch ? TOUCH_FILE_ACCEPT : DRAWING_FILE_ACCEPT, pickFiles, handleFileChange }
}
