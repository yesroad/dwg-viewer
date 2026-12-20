import { AcApDocManager } from '@mlightcad/cad-simple-viewer'
import { waitUntilDrawn } from './view'

// 엔진의 이미지 저장 함수를 쓰지 않는 것은 배치의 뷰포트 안을 그리지 않기 때문. 화면에 그리는 함수를 화면 크기의 조각마다 불러 이어 붙이는 방식
function drawToCanvas(longSide: number): HTMLCanvasElement {
  const { curView } = AcApDocManager.instance
  const { width, height, internalCamera, activeLayoutView, cadScene } = curView
  const screen = curView.renderer.internalRenderer.domElement
  const scale = longSide / Math.max(width, height)

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이 브라우저에서는 이미지를 만들 수 없어요.')

  for (let y = 0; y < canvas.height; y += screen.height) {
    for (let x = 0; x < canvas.width; x += screen.width) {
      internalCamera.setViewOffset(canvas.width, canvas.height, x, y, screen.width, screen.height)
      activeLayoutView.render(cadScene)
      context.drawImage(screen, x, y)
    }
  }
  internalCamera.clearViewOffset()
  curView.isDirty = true
  return canvas
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((image) => {
      if (image) resolve(image)
      else reject(new Error('이 기기에서 만들 수 있는 크기를 넘었어요.'))
      // 크기를 0으로 줄이는 것은 사파리가 다 쓴 캔버스의 메모리를 늦게 돌려주기 때문
      canvas.width = 0
      canvas.height = 0
    }, 'image/png')
  })
}

export async function captureView(longSide: number): Promise<Blob> {
  await waitUntilDrawn()
  return toPng(drawToCanvas(longSide))
}

export async function captureMonochromeView(longSide: number): Promise<Blob> {
  const { curView } = AcApDocManager.instance
  await waitUntilDrawn()
  curView.setReadingMode(true)
  const canvas = drawToCanvas(longSide)
  curView.setReadingMode(false)
  return toPng(canvas)
}
