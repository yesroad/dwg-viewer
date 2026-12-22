import { THUMBNAIL_HEIGHT, THUMBNAIL_WIDTH } from '@/constants/limits'
import { createCanvas, toPng } from '@/engine/canvas'

// 목록에 보일 그림. 폭에 맞추므로 세로로 긴 쪽은 윗부분만 보임
export function captureThumbnail(page: HTMLCanvasElement): Promise<Blob> {
  const { canvas, context } = createCanvas(THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT)
  const height = (page.height * THUMBNAIL_WIDTH) / page.width
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT)
  context.imageSmoothingQuality = 'high'
  context.drawImage(page, 0, Math.max(0, (THUMBNAIL_HEIGHT - height) / 2), THUMBNAIL_WIDTH, height)
  return toPng(canvas)
}
