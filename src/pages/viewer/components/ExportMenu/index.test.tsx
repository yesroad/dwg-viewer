import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { ExportActions } from '@/pages/viewer/hooks/useExport'
import { setScreenWidth } from '@/test/screenWidth'
import type { Drawing } from '@/types/drawing'
import type { Sheet } from '@/types/export'
import { ExportMenu } from './index'

const DATE = '2026-12-22T00:00:00.000Z'
const DRAWING: Drawing = {
  hash: 'a',
  name: '평면도.dwg',
  size: 1024,
  format: 'dwg',
  version: 'AC1032',
  folderId: null,
  thumbnail: null,
  summary: null,
  openFailure: null,
  openedAt: DATE,
  createdAt: DATE,
  updatedAt: DATE,
}

const doNothing = async () => {}

function openSheets(sheetCount: number) {
  setScreenWidth(390)
  const shareImages = vi.fn<(sheets: Sheet[]) => Promise<void>>().mockResolvedValue()
  const box = { min: { x: 0, y: 0 }, max: { x: 1, y: 1 } }
  const actions: ExportActions = {
    saveImage: doNothing,
    shareImage: doNothing,
    savePdf: doNothing,
    sharePdf: doNothing,
    sheets: {
      list: () => Array.from({ length: sheetCount }, (_, i) => ({ number: i + 1, box })),
      saveImages: doNothing,
      shareImages,
      imageShareLimit: 10,
      savePdf: doNothing,
      sharePdf: doNothing,
    },
    saveOriginal: doNothing,
    shareOriginal: undefined,
    printDrawing: doNothing,
    markChoice: null,
  }
  render(<ExportMenu trigger={<button type="button">내보내기</button>} drawing={DRAWING} actions={actions} />)
  fireEvent.click(screen.getByRole('button', { name: '내보내기' }))
  fireEvent.click(screen.getByRole('button', { name: '도곽별' }))
  return shareImages
}

it('한 번에 공유할 수 있는 수보다 많이 고르면 이미지 공유만 끄고 이유를 보여 준다', () => {
  const shareImages = openSheets(11)
  expect(screen.getByRole('button', { name: '이미지 공유' })).toBeDisabled()
  expect(screen.getByText('공유는 한 번에 10장까지')).toBeVisible()
  expect(screen.getByRole('button', { name: '이미지 저장' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'PDF 공유' })).toBeEnabled()

  fireEvent.click(screen.getByRole('button', { name: '11번째 장' }))
  expect(screen.queryByText('공유는 한 번에 10장까지')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '이미지 공유' }))
  expect(shareImages.mock.calls[0][0]).toHaveLength(10)
})
